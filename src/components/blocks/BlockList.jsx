import { useMemo, useState } from 'react'
import { Plus, Search, Tag, X } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import {
  deleteBlock,
  duplicateBlock,
  selectBlock,
  selectSnippet,
  setSearchQuery,
  updateBlock,
  updateSnippet,
} from '@/features/blocks/blocksSlice'
import {
  addCategory,
  deleteCategory,
  normalizeCategoryName,
  isDuplicateCategoryName,
  renameCategory,
  selectCategory,
} from '@/features/categories/categoriesSlice'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { CategoryTopicGroup } from '@/components/blocks/CategoryTopicGroup'
import { AdvancedImportDialog } from '@/components/blocks/AdvancedImportDialog'

export function BlockList({ onAfterSelect, onRequestCreateTopic, treeState }) {
  const dispatch = useAppDispatch()
  const { items: blocks, selectedBlockId, selectedSnippetId, searchQuery } =
    useAppSelector((state) => state.blocks)
  const { items: categories, selectedCategoryId } = useAppSelector((state) => state.categories)
  const activeCategoryId =
    blocks.find((block) => block.id === selectedBlockId)?.categoryId || selectedCategoryId
  const [newCategoryName, setNewCategoryName] = useState('')
  const [categoryError, setCategoryError] = useState('')
  const [categoryEditError, setCategoryEditError] = useState('')
  const [editingCategoryId, setEditingCategoryId] = useState(null)
  const [categoryDraft, setCategoryDraft] = useState('')
  const [editingTopicId, setEditingTopicId] = useState(null)
  const [topicDraft, setTopicDraft] = useState('')
  const [pendingDeleteTopicId, setPendingDeleteTopicId] = useState(null)
  const [pendingDeleteCategoryId, setPendingDeleteCategoryId] = useState(null)
  const [localCollapsedCategoryIds, setLocalCollapsedCategoryIds] = useState(() => new Set())
  const [localExpandedTopicIds, setLocalExpandedTopicIds] = useState(() => new Set())
  const collapsedCategoryIds = treeState?.collapsedCategoryIds ?? localCollapsedCategoryIds
  const setCollapsedCategoryIds =
    treeState?.setCollapsedCategoryIds ?? setLocalCollapsedCategoryIds
  const expandedTopicIds = treeState?.expandedTopicIds ?? localExpandedTopicIds
  const setExpandedTopicIds = treeState?.setExpandedTopicIds ?? setLocalExpandedTopicIds

  const normalizedQuery = searchQuery.trim().toLowerCase()
  const groups = useMemo(
    () =>
      categories
        .map((category) => ({
          categoryId: category.id,
          name: category.name,
          items: blocks.filter((block) => {
            if (block.categoryId !== category.id) return false
            if (!normalizedQuery) return true
            const categoryMatch = category.name.toLowerCase().includes(normalizedQuery)
            const topicMatch = block.title.toLowerCase().includes(normalizedQuery)
            const snippetMatch = block.snippets.some((snippet) =>
              snippet.title.toLowerCase().includes(normalizedQuery),
            )
            return categoryMatch || topicMatch || snippetMatch
          }),
        }))
        .filter((group) => !normalizedQuery || group.items.length > 0),
    [blocks, categories, normalizedQuery],
  )

  const handleAddCategory = (event) => {
    event.preventDefault()
    const name = normalizeCategoryName(newCategoryName)
    if (!name) {
      setCategoryError('Enter a category name.')
      return
    }
    if (isDuplicateCategoryName(categories, name)) {
      setCategoryError('A category with this name already exists.')
      return
    }
    dispatch(selectBlock(null))
    dispatch(addCategory(name))
    setNewCategoryName('')
    setCategoryError('')
    onAfterSelect?.()
  }

  const handleAddTopic = () => {
    if (!activeCategoryId || !categories.some((category) => category.id === activeCategoryId)) {
      return
    }
    onRequestCreateTopic?.(activeCategoryId)
  }

  const toggleCategory = (categoryId) => {
    setCollapsedCategoryIds((current) => {
      const next = new Set(current)
      if (next.has(categoryId)) next.delete(categoryId)
      else next.add(categoryId)
      return next
    })
  }

  const toggleTopic = (topicId) => {
    setExpandedTopicIds((current) => {
      const next = new Set(current)
      if (next.has(topicId)) next.delete(topicId)
      else next.add(topicId)
      return next
    })
  }

  const handleSelectCategory = (categoryId) => {
    dispatch(selectBlock(null))
    dispatch(selectCategory(categoryId))
    onAfterSelect?.()
  }

  const startCategoryRename = (category) => {
    setEditingCategoryId(category.id)
    setCategoryDraft(category.name)
    setCategoryEditError('')
  }

  const saveCategoryRename = (categoryId) => {
    const name = normalizeCategoryName(categoryDraft)
    if (!name) {
      setCategoryEditError('Enter a category name.')
      return
    }
    if (isDuplicateCategoryName(categories, name, categoryId)) {
      setCategoryEditError('A category with this name already exists.')
      return
    }
    dispatch(renameCategory({ id: categoryId, name }))
    setEditingCategoryId(null)
    setCategoryEditError('')
  }

  const startTopicRename = (block) => {
    setEditingTopicId(block.id)
    setTopicDraft(block.title)
  }

  const handleSelectTopic = (blockId) => {
    const block = blocks.find((item) => item.id === blockId)
    if (!block) return
    dispatch(selectCategory(block.categoryId))
    dispatch(selectBlock(blockId))
    onAfterSelect?.()
  }

  const pendingCategory = categories.find((category) => category.id === pendingDeleteCategoryId)
  const pendingTopics = blocks.filter((block) => block.categoryId === pendingDeleteCategoryId)
  const pendingTopic = blocks.find((block) => block.id === pendingDeleteTopicId)

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="space-y-2.5 border-b border-neutral-200 p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-500">
            <Tag className="h-3.5 w-3.5" />
            <span>Categories</span>
          </div>
          <span className="text-[11px] text-neutral-400">{categories.length}</span>
        </div>

        <form onSubmit={handleAddCategory} className="space-y-1">
          <div className="flex gap-1.5">
            <Input
              aria-label="New category name"
              value={newCategoryName}
              onChange={(event) => {
                setNewCategoryName(event.target.value)
                if (categoryError) setCategoryError('')
              }}
              placeholder="Category name..."
              className="h-8 min-w-0 text-xs"
            />
            <Button type="submit" size="sm" aria-label="Add category" title="Add category">
              <Plus className="h-3.5 w-3.5" />
              <span className="whitespace-nowrap text-[10px]">Add Category</span>
            </Button>
          </div>
          {categoryError && <p className="text-xs text-red-600">{categoryError}</p>}
        </form>

        <Button
          type="button"
          size="sm"
          className="w-full justify-start"
          onClick={handleAddTopic}
          disabled={!activeCategoryId}
          title={activeCategoryId ? 'Add a topic to the selected category' : 'Select a category first'}
        >
          <Plus className="h-3.5 w-3.5" />
          Add Topic
        </Button>

        <AdvancedImportDialog />

        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
          <Input
            aria-label="Search categories, topics, and snippets"
            value={searchQuery}
            onChange={(event) => dispatch(setSearchQuery(event.target.value))}
            placeholder="Search tree..."
            className="h-8 pl-8 pr-7 text-xs"
          />
          {searchQuery && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => dispatch(setSearchQuery(''))}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto p-2">
        {groups.length === 0 ? (
          <p className="p-4 text-center text-xs text-neutral-500">
            {normalizedQuery ? `No results for “${searchQuery}”.` : 'Add a category to get started.'}
          </p>
        ) : (
          groups.map((group) => {
            const category = categories.find((item) => item.id === group.categoryId)
            const editingCategory = editingCategoryId === group.categoryId
            return (
              <CategoryTopicGroup
                key={group.categoryId}
                group={group}
                collapsed={!normalizedQuery && collapsedCategoryIds.has(group.categoryId)}
                selected={activeCategoryId === group.categoryId}
                selectedBlockId={selectedBlockId}
                selectedSnippetId={selectedSnippetId}
                expandedTopicIds={expandedTopicIds}
                dragDisabled={Boolean(normalizedQuery)}
                editingCategory={editingCategory}
                categoryDraft={categoryDraft}
                categoryError={categoryEditError}
                onCategoryDraftChange={setCategoryDraft}
                onSaveCategory={() => saveCategoryRename(group.categoryId)}
                onCancelCategory={() => {
                  setEditingCategoryId(null)
                  setCategoryEditError('')
                }}
                onRenameCategory={() => startCategoryRename(category)}
                onDeleteCategory={() => setPendingDeleteCategoryId(group.categoryId)}
                topicEditingId={editingTopicId}
                topicDraft={topicDraft}
                onTopicDraftChange={setTopicDraft}
                onSaveTopic={(blockId) => {
                  dispatch(updateBlock({ id: blockId, title: topicDraft }))
                  setEditingTopicId(null)
                }}
                onCancelTopic={() => setEditingTopicId(null)}
                onRenameTopic={startTopicRename}
                onDeleteTopic={(block) => setPendingDeleteTopicId(block.id)}
                onDuplicateTopic={(blockId) => dispatch(duplicateBlock(blockId))}
                onToggleCategory={() => toggleCategory(group.categoryId)}
                onSelectCategory={() => handleSelectCategory(group.categoryId)}
                onToggleTopic={toggleTopic}
                onSelectTopic={handleSelectTopic}
                onSelectSnippet={(blockId, snippetId) => {
                  const block = blocks.find((item) => item.id === blockId)
                  if (block) {
                    dispatch(selectCategory(block.categoryId))
                    dispatch(selectBlock(blockId))
                  }
                  dispatch(selectSnippet(snippetId))
                  onAfterSelect?.()
                }}
                onRenameSnippet={(blockId, snippetId, title) =>
                  dispatch(updateSnippet({ blockId, snippetId, title }))
                }
              />
            )
          })
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pendingTopic)}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteTopicId(null)
        }}
        title={`Delete topic "${pendingTopic?.title || 'Untitled Topic'}"?`}
        description="This topic and all its snippets will be permanently deleted."
        confirmLabel="Delete Topic"
        onConfirm={() => {
          if (pendingTopic) dispatch(deleteBlock(pendingTopic.id))
          setPendingDeleteTopicId(null)
        }}
      />

      <ConfirmDialog
        open={Boolean(pendingCategory)}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteCategoryId(null)
        }}
        title={`Delete category "${pendingCategory?.name ?? ''}"?`}
        description="This permanently deletes the category, all listed topics, and every snippet inside them."
        details={
          pendingTopics.length > 0 ? (
            <ul className="max-h-40 list-disc space-y-1 overflow-y-auto pl-5 text-sm text-neutral-700">
              {pendingTopics.map((topic) => (
                <li key={topic.id}>
                  <span className="font-medium">{topic.title || 'Untitled Topic'}</span>
                  <span className="text-neutral-500">
                    {' '}
                    — {topic.snippets.length} {topic.snippets.length === 1 ? 'snippet' : 'snippets'}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-neutral-600">This category contains no topics.</p>
          )
        }
        confirmLabel="Delete Category & Topics"
        onConfirm={() => {
          if (pendingCategory) dispatch(deleteCategory(pendingCategory.id))
          setPendingDeleteCategoryId(null)
        }}
      />
    </div>
  )
}
