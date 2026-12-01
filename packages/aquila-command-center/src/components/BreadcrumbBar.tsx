import React from 'react';

export interface BreadcrumbItem {
  prefix?: string;
  label: string;
  onClick?: () => void;
}

interface Props {
  items: BreadcrumbItem[];
  rightSlot?: React.ReactNode;
}

export const BreadcrumbBar: React.FC<Props> = ({ items, rightSlot }) => {
  return (
    <nav className="aq-breadcrumb-bar" aria-label="Breadcrumb">
      <ol className="aq-breadcrumb-list">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <React.Fragment key={`${item.prefix || ''}-${item.label}-${idx}`}>
              {idx > 0 && (
                <li className="aq-breadcrumb-sep" aria-hidden="true">
                  →
                </li>
              )}
              <li className="aq-breadcrumb-item">
                {item.onClick && !isLast ? (
                  <button
                    type="button"
                    className="aq-breadcrumb-link"
                    onClick={item.onClick}
                  >
                    {item.prefix && (
                      <span className="aq-breadcrumb-prefix">{item.prefix}</span>
                    )}
                    <span>{item.label}</span>
                  </button>
                ) : (
                  <span
                    className={`aq-breadcrumb-current ${isLast ? 'active' : ''}`}
                    aria-current={isLast ? 'page' : undefined}
                  >
                    {item.prefix && (
                      <span className="aq-breadcrumb-prefix">{item.prefix}</span>
                    )}
                    <span>{item.label}</span>
                  </span>
                )}
              </li>
            </React.Fragment>
          );
        })}
      </ol>

      {rightSlot && <div className="aq-breadcrumb-right">{rightSlot}</div>}
    </nav>
  );
};
