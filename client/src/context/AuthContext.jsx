import React, { createContext, useContext, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  setCredentials,
  setUser,
  logout as logoutAction,
  selectCurrentUser,
  selectIsAuthenticated,
  selectAuthToken
} from '../store/slices/authSlice';
import { useLoginMutation, useGetMeQuery } from '../store/api/apiSlice';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const dispatch = useDispatch();
  const user = useSelector(selectCurrentUser);
  const token = useSelector(selectAuthToken);
  const isAuthenticated = useSelector(selectIsAuthenticated);

  const {
    data: meData,
    isLoading: isMeLoading,
    error: meError
  } = useGetMeQuery(undefined, {
    skip: !token
  });

  useEffect(() => {
    if (meData?.data) {
      dispatch(setUser(meData.data));
    } else if (meError) {
      if (meError.status === 401) {
        dispatch(logoutAction());
      }
    }
  }, [meData, meError, dispatch]);

  const [loginMutation, { isLoading: isLoginLoading }] = useLoginMutation();

  const login = async (email, password) => {
    try {
      const res = await loginMutation({ email, password }).unwrap();
      const userData = res.data?.user || res.user;
      const authToken = res.data?.token || res.token;
      if (authToken) {
        dispatch(setCredentials({ user: userData, token: authToken }));
      }
      return userData;
    } catch (err) {
      const message = err?.data?.message || err?.message || 'Login failed';
      throw new Error(message);
    }
  };

  const logout = () => {
    dispatch(logoutAction());
  };

  const loading = token ? (!user && isMeLoading) : false;

  const value = {
    user,
    token,
    loading,
    error: meError,
    login,
    logout,
    isAuthenticated: !!user && isAuthenticated,
    isHqAdmin: user?.role === 'HQ_ADMIN',
    isManager: user?.role === 'OUTLET_MANAGER',
    isCashier: user?.role === 'CASHIER'
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
