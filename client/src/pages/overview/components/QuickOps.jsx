import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShoppingCart, Layers, Boxes } from 'lucide-react';
import { Card } from '../../../components/common/Card';

export const QuickOps = () => {
  const navigate = useNavigate();

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
      gridAutoRows: '1fr',
      gap: '1rem',
      alignItems: 'stretch'
    }}>
      <Card style={{ height: '100%', minHeight: '84px', justifyContent: 'center' }} onClick={() => navigate('/pos')}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--primary-light)',
            color: 'var(--primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <ShoppingCart size={20} />
          </div>
          <div>
            <div style={{ fontWeight: '600', fontSize: '15px' }}>Point of Sale Register</div>
            <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
              Take orders and process payments
            </div>
          </div>
        </div>
      </Card>

      <Card style={{ height: '100%', minHeight: '84px', justifyContent: 'center' }} onClick={() => navigate('/outlet-menu')}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: 'var(--radius-md)',
            background: '#fef3c7',
            color: '#b45309',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <Layers size={20} />
          </div>
          <div>
            <div style={{ fontWeight: '600', fontSize: '15px' }}>Outlet Menu &amp; Prices</div>
            <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
              Set store-specific pricing and items
            </div>
          </div>
        </div>
      </Card>

      <Card style={{ height: '100%', minHeight: '84px', justifyContent: 'center' }} onClick={() => navigate('/inventory')}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: 'var(--radius-md)',
            background: '#dcfce7',
            color: '#15803d',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <Boxes size={20} />
          </div>
          <div>
            <div style={{ fontWeight: '600', fontSize: '15px' }}>Inventory &amp; Stock</div>
            <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
              Manage outlet stock levels and alerts
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};
