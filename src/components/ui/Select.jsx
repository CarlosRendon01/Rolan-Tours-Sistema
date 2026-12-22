import { forwardRef } from 'react';

const Select = forwardRef(function Select({ className = '', children, ...props }, ref) {
  return <select {...props} className={`ui-select ${className}`} ref={ref}>{children}</select>;
});
export default Select;
