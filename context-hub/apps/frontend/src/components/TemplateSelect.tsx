import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
import { TemplateRegistry } from '../utils/templateRegistry';

type Props = {
  value: string | null;
  onChange: (id: string | null) => void;
  size?: 'sm' | 'default';
};

export default function TemplateSelect({
  value,
  onChange,
  size = 'sm',
}: Props) {
  const items = TemplateRegistry.list();
  return (
    <Select
      value={value ?? 'none'}
      onValueChange={v => onChange(v === 'none' ? null : v)}
    >
      <SelectTrigger size={size} className="w-[220px]">
        <SelectValue placeholder="Select a template" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="none">No template</SelectItem>
        {items.map(t => (
          <SelectItem key={t.id} value={t.id}>
            {t.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
