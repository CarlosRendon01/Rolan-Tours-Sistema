import { forwardRef } from 'react';

const Form = forwardRef(function Form({ className = '', children, ...props }, ref) {
  return <form {...props} className={`ui-form ${className}`} ref={ref}>{children}</form>;
});
export default Form;
