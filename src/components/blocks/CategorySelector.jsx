import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import {
  addCategory,
  isDuplicateCategoryName,
  normalizeCategoryName,
} from '@/features/categories/categoriesSlice'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { createId } from '@/lib/utils'

const NONE_VALUE = '__uncategorized__'
const CREATE_VALUE = '__create_new__'

export function CategorySelector({ value, onChange, className }) {
  const dispatch = useAppDispatch()
  const categories = useAppSelector((state) => state.categories.items)
  const [creating, setCreating] = useState(false)
  const [draftName, setDraftName] = useState('')
  const [error, setError] = useState('')

  const handleSelectChange = (next) => {
    if (next === CREATE_VALUE) {
      setCreating(true)
      setDraftName('')
      setError('')
      return
    }
    onChange(next === NONE_VALUE ? null : next)
  }

  const handleCreate = (e) => {
    e.preventDefault()
    const clean = normalizeCategoryName(draftName)
    if (!clean) {
      setError('Enter a category name.')
      return
    }
    if (isDuplicateCategoryName(categories, clean)) {
      setError('Category already exists.')
      return
    }
    const id = createId('cat')
    dispatch({ type: addCategory.type, payload: { id, name: clean } })
    onChange(id)
    setCreating(false)
    setDraftName('')
    setError('')
  }

  if (creating) {
    return (
      <form onSubmit={handleCreate} className="space-y-1">
        <div className="flex items-center gap-1.5">
          <Input
            value={draftName}
            onChange={(e) => {
              setDraftName(e.target.value)
              if (error) setError('')
            }}
            placeholder="New category..."
            className="h-9"
            autoFocus
          />
          <Button type="submit" size="sm">
            Add
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label="Cancel new category"
            onClick={() => {
              setCreating(false)
              setError('')
            }}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
        {error && <p className="text-xs text-red-600">{error}</p>}
      </form>
    )
  }

  const selectValue = value && categories.some((c) => c.id === value) ? value : NONE_VALUE

  return (
    <Select value={selectValue} onValueChange={handleSelectChange}>
      <SelectTrigger className={className} aria-label="Block category">
        <SelectValue placeholder="Uncategorized" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NONE_VALUE}>Uncategorized</SelectItem>
        {categories.length > 0 && <SelectSeparator />}
        {categories.map((cat) => (
          <SelectItem key={cat.id} value={cat.id}>
            {cat.name}
          </SelectItem>
        ))}
        <SelectSeparator />
        <SelectItem value={CREATE_VALUE}>
          <span className="inline-flex items-center gap-1.5 font-medium text-neutral-900">
            <Plus className="h-3.5 w-3.5" />
            Create new category...
          </span>
        </SelectItem>
      </SelectContent>
    </Select>
  )
}
