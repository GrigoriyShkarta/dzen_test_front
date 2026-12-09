export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  options: readonly SelectOption[];
  error?: string;
  selectSize?: 'sm' | 'md';
  inline?: boolean;
  wrapperClassName?: string;
  labelClassName?: string;
  selectClassName?: string;
}