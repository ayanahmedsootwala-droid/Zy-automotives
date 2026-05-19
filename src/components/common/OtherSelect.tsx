import React from 'react';
/**
 * OtherSelect — a <Select> that reveals a text input when "other" is chosen.
 * Fully controlled; pass value/onChange and the predefined options.
 */
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface OtherSelectProps {
  id?: string;
  label?: string;
  options: string[];
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  required?: boolean;
  otherPlaceholder?: string;
}

const OTHER_KEY = '__other__';

export default function OtherSelect({
  id,
  label,
  options,
  value,
  onChange,
  placeholder = 'Select…',
  required = false,
  otherPlaceholder = 'Please specify…',
}: OtherSelectProps) {
  const isOther = value !== '' && !options.includes(value);
  const selectVal = isOther ? OTHER_KEY : value;

  const handleSelect = (v: string) => {
    if (v === OTHER_KEY) {
      onChange('');
    } else {
      onChange(v);
    }
  };

  return (
    <div className="space-y-2">
      {label && <Label htmlFor={id}>{label}{required && <span className="text-destructive ml-0.5">*</span>}</Label>}
      <Select value={selectVal} onValueChange={handleSelect}>
        <SelectTrigger id={id} className="h-10">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map(opt => (
            <SelectItem key={opt} value={opt}>{opt}</SelectItem>
          ))}
          <SelectItem value={OTHER_KEY}>Other…</SelectItem>
        </SelectContent>
      </Select>
      {isOther || selectVal === OTHER_KEY ? (
        <Input
          value={isOther ? value : ''}
          onChange={e => onChange(e.target.value)}
          placeholder={otherPlaceholder}
          className="h-10"
          required={required}
        />
      ) : null}
    </div>
  );
}
