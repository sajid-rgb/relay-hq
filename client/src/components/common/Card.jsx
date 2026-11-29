import React from 'react';
export const Card = ({
  title,
  subtitle,
  icon,
  badge,
  actions,
  headerBorder = true,
  headerBackground,
  flush = false,
  noPadding = false,
  bodyStyle = {},
  footer,
  footerStyle = {},
  children,
  className = '',
  style = {},
  onClick,
  ...rest
}) => {
  const hasHeader = title || subtitle || icon || badge || actions;
  const isFlush = flush || Boolean(footer);

  return (
    <div
      className={`card ${isFlush ? 'card-flush' : ''} ${className}`.trim()}
      style={{
        ...style,
        ...(onClick ? { cursor: 'pointer' } : {})
      }}
      onClick={onClick}
      {...rest}
    >
      {hasHeader && (
        <div
          className="card-header"
          style={{
            ...(!headerBorder ? { borderBottom: 'none', paddingBottom: 0, marginBottom: 0 } : {}),
            ...(headerBackground ? { background: headerBackground } : {})
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1, minWidth: 0 }}>
            {icon && <span style={{ display: 'inline-flex', flexShrink: 0, alignItems: 'center' }}>{icon}</span>}
            <div style={{ minWidth: 0 }}>
              {title && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                  <h3 className="card-title" style={{ margin: 0 }}>{title}</h3>
                  {badge && <span>{badge}</span>}
                </div>
              )}
              {subtitle && (
                <p style={{ margin: '0.15rem 0 0 0', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          {actions && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
              {actions}
            </div>
          )}
        </div>
      )}

      <div
        className="card-body"
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          minHeight: 0,
          ...(noPadding ? { padding: 0 } : {}),
          ...bodyStyle
        }}
      >
        {children}
      </div>

      {footer && (
        <div
          className="card-footer"
          style={{
            marginTop: 'auto',
            ...footerStyle
          }}
        >
          {footer}
        </div>
      )}
    </div>
  );
};

Card.Header = ({ children, style = {}, className = '' }) => (
  <div className={`card-header ${className}`.trim()} style={style}>
    {children}
  </div>
);

Card.Title = ({ children, style = {}, className = '' }) => (
  <h3 className={`card-title ${className}`.trim()} style={{ margin: 0, ...style }}>
    {children}
  </h3>
);

Card.Body = ({ children, style = {}, className = '', noPadding = false }) => (
  <div
    className={`card-body ${className}`.trim()}
    style={{
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      minHeight: 0,
      ...(noPadding ? { padding: 0 } : {}),
      ...style
    }}
  >
    {children}
  </div>
);

Card.Footer = ({ children, style = {}, className = '' }) => (
  <div
    className={`card-footer ${className}`.trim()}
    style={{
      marginTop: 'auto',
      ...style
    }}
  >
    {children}
  </div>
);

export default Card;
