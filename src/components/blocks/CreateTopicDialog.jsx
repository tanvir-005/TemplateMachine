import { useState } from 'react'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { addBlock, selectBlock } from '@/features/blocks/blocksSlice'
import { selectCategory } from '@/features/categories/categoriesSlice'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function CreateTopicDialog({ open, onOpenChange, categoryId, onCreated }) {
  const dispatch = useAppDispatch()
  const categories = useAppSelector((state) => state.categories.items)
  const category = categories.find((item) => item.id === categoryId)
  const [title, setTitle] = useState('')
  const [error, setError] = useState('')

  const handleOpenChange = (nextOpen) => {
    if (!nextOpen) {
      setTitle('')
      setError('')
    }
    onOpenChange(nextOpen)
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const cleanTitle = title.trim()
    if (!cleanTitle) {
      setError('Enter a topic name.')
      return
    }
    if (!category) {
      setError('This category is no longer available. Select a category and try again.')
      return
    }

    const action = dispatch(addBlock({ title: cleanTitle, categoryId: category.id }))
    dispatch(selectCategory(category.id))
    dispatch(selectBlock(action.payload.id))
    handleOpenChange(false)
    onCreated?.()
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add topic to {category?.name || 'category'}</DialogTitle>
          <DialogDescription>
            Choose a name for the topic. You can rename it later from the category tree.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="new-topic-title">Topic name</Label>
            <Input
              id="new-topic-title"
              aria-invalid={Boolean(error)}
              value={title}
              onChange={(event) => {
                setTitle(event.target.value)
                if (error) setError('')
              }}
              placeholder="e.g., Binary Search"
              autoFocus
            />
            {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!category}>
              Create Topic
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
