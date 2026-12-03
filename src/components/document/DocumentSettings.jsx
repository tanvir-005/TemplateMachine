import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { updateDocumentSettings } from '@/features/document/documentSlice'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'

function SegmentedButtons({ options, value, onChange, ariaLabel }) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="grid grid-flow-col auto-cols-fr rounded-lg border border-neutral-200 bg-neutral-100 p-0.5"
    >
      {options.map((opt) => {
        const active = value === opt.value
        return (
          <button
            key={String(opt.value)}
            type="button"
            onClick={() => onChange(opt.value)}
            className={cn(
              'rounded-md px-2 py-1 text-xs font-medium transition-colors cursor-pointer',
              active
                ? 'bg-white text-neutral-900 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900',
            )}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}

export function DocumentSettings({ compact = false }) {
  const dispatch = useAppDispatch()
  const settings = useAppSelector((state) => state.document)

  const update = (patch) => dispatch(updateDocumentSettings(patch))

  return (
    <div className={cn('space-y-3.5', compact && 'space-y-3')}>
      <div className="space-y-1.5">
        <Label>Page Size</Label>
        <Select value={settings.pageSize} onValueChange={(pageSize) => update({ pageSize })}>
          <SelectTrigger className="h-8 text-xs" aria-label="Page size">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="A4">A4 (210 × 297 mm)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label>Orientation</Label>
        <SegmentedButtons
          ariaLabel="Page orientation"
          value={settings.orientation}
          onChange={(orientation) => update({ orientation })}
          options={[
            { value: 'portrait', label: 'Portrait' },
            { value: 'landscape', label: 'Landscape' },
          ]}
        />
      </div>

      <div className="space-y-1.5">
        <Label>Content Columns</Label>
        <SegmentedButtons
          ariaLabel="Content columns"
          value={settings.columns}
          onChange={(columns) => update({ columns })}
          options={[
            { value: 1, label: '1 Col' },
            { value: 2, label: '2 Cols' },
            { value: 3, label: '3 Cols' },
          ]}
        />
        <p className="text-[11px] text-neutral-500">
          The table of contents and content use the selected column count.
        </p>
      </div>

      <div className="space-y-1.5">
        <Label>Margins</Label>
        <SegmentedButtons
          ariaLabel="Page margins"
          value={settings.margin}
          onChange={(margin) => update({ margin })}
          options={[
            { value: 'standard', label: 'Standard' },
            { value: 'compact', label: 'Compact' },
          ]}
        />
      </div>

      <div className="space-y-1.5">
        <Label>Font Size</Label>
        <SegmentedButtons
          ariaLabel="Document font size"
          value={settings.fontSize}
          onChange={(fontSize) => update({ fontSize })}
          options={[
            { value: 'small', label: 'Small' },
            { value: 'medium', label: 'Medium' },
            { value: 'large', label: 'Large' },
          ]}
        />
      </div>

      <div className="space-y-2.5 pt-1">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor={`switch-cover-${compact ? 'c' : 'f'}`} className="cursor-pointer">
            Include Cover Page
          </Label>
          <Switch
            id={`switch-cover-${compact ? 'c' : 'f'}`}
            checked={settings.includeCover}
            onCheckedChange={(includeCover) => update({ includeCover })}
          />
        </div>

        <div className="flex items-center justify-between gap-2">
          <Label htmlFor={`switch-toc-${compact ? 'c' : 'f'}`} className="cursor-pointer">
            Include Table of Contents
          </Label>
          <Switch
            id={`switch-toc-${compact ? 'c' : 'f'}`}
            checked={settings.includeTOC}
            onCheckedChange={(includeTOC) => update({ includeTOC })}
          />
        </div>

        <div className="flex items-center justify-between gap-2">
          <Label htmlFor={`switch-pages-${compact ? 'c' : 'f'}`} className="cursor-pointer">
            Show Page Numbers
          </Label>
          <Switch
            id={`switch-pages-${compact ? 'c' : 'f'}`}
            checked={settings.pageNumbers}
            onCheckedChange={(pageNumbers) => update({ pageNumbers })}
          />
        </div>
      </div>
    </div>
  )
}
