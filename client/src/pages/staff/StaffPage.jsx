import React, { useState } from 'react';
import {
  useGetUsersQuery,
  useRegisterUserMutation,
  useGetOutletsQuery
} from '../../store/api/apiSlice';
import { RegisterStaffForm } from './components/RegisterStaffForm';
import { StaffTable } from './components/StaffTable';

export const StaffPage = () => {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const { data: outletsData, isLoading: outletsLoading } = useGetOutletsQuery({ all: true });
  const { data: usersData, isLoading: usersLoading, error: usersError } = useGetUsersQuery({
    page,
    limit
  });
  const [registerUser, { isLoading: submitting }] = useRegisterUserMutation();

  const outlets = outletsData?.data || [];
  const users = usersData?.data || [];

  // Form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('CASHIER');
  const [outletId, setOutletId] = useState('');

  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleRegister = async (e) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');

    try {
      const payload = {
        name: name.trim(),
        email: email.trim(),
        password,
        role,
        outletId: role === 'HQ_ADMIN' ? null : parseInt(outletId || outlets[0]?.id, 10)
      };

      const res = await registerUser(payload).unwrap();
      if (res.success || res.data) {
        setSuccessMsg(`User '${name}' registered successfully with role '${role}'!`);
        setName('');
        setEmail('');
        setPassword('');
      }
    } catch (err) {
      setErrorMsg(err?.data?.message || err?.message || 'Registration failed');
    }
  };

  return (
    <div>
      <div style={{ marginBottom: '1.25rem' }}>
        <h2 className="page-title">Staff &amp; Role Management</h2>
        <p className="page-subtitle">
          Manage personnel, assign store scopes, and register new staff members.
        </p>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(300px, 380px) 1fr',
        gridAutoRows: '1fr',
        gap: '1.25rem',
        alignItems: 'stretch'
      }}>
        {/* Register Staff Form */}
        <RegisterStaffForm
          name={name}
          setName={setName}
          email={email}
          setEmail={setEmail}
          password={password}
          setPassword={setPassword}
          role={role}
          setRole={setRole}
          outletId={outletId}
          setOutletId={setOutletId}
          outlets={outlets}
          outletsLoading={outletsLoading}
          submitting={submitting}
          onSubmit={handleRegister}
          successMsg={successMsg}
          errorMsg={errorMsg}
        />

        <StaffTable
          users={users}
          outlets={outlets}
          usersLoading={usersLoading}
          pagination={usersData?.pagination}
          onPageChange={(p) => setPage(p)}
          onPageSizeChange={(s) => {
            setLimit(s);
            setPage(1);
          }}
        />
      </div>
    </div>
  );
};
