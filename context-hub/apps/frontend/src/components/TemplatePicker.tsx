import { useMemo } from 'react';
import {
  TemplateRegistry,
  TemplateDefinition,
} from '../utils/templateRegistry';
import { Card } from './ui/card';
import { Button } from './ui/button';

type Props = {
  selectedId?: string | null;
  onSelect: (id: string | null) => void;
};

export default function TemplatePicker({ selectedId, onSelect }: Props) {
  const items = useMemo<TemplateDefinition[]>(
    () => TemplateRegistry.list(),
    []
  );

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="text-sm font-medium">Template</div>
        <Button variant="ghost" size="sm" onClick={() => onSelect(null)}>
          Clear
        </Button>
      </div>
      <div className="grid grid-cols-1 gap-2">
        {items.map(t => (
          <Card
            key={t.id}
            className={`p-3 cursor-pointer border ${selectedId === t.id ? 'border-blue-600 ring-2 ring-blue-100' : ''}`}
            onClick={() => onSelect(t.id)}
          >
            <div className="flex items-center justify-between">
              <div className="font-medium">{t.name}</div>
              {selectedId === t.id && (
                <span className="text-xs text-blue-700">selected</span>
              )}
            </div>
            <div className="text-xs text-gray-600 mt-1">{t.description}</div>
            {t.tags?.length ? (
              <div className="mt-2 flex flex-wrap gap-1">
                {t.tags.map(tag => (
                  <span
                    key={tag}
                    className="text-[10px] px-1.5 py-0.5 bg-gray-100 rounded border"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            ) : null}
          </Card>
        ))}
      </div>
    </div>
  );
}
