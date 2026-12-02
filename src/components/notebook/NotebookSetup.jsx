import { useState } from 'react'
import { ArrowRight, Plus, RotateCcw, Trash2, Users } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import {
  addMember,
  removeMember,
  resetNotebook,
  setActiveView,
  updateMember,
  updateNotebookMeta,
} from '@/features/notebook/notebookSlice'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'

export function NotebookSetup() {
  const dispatch = useAppDispatch()
  const notebook = useAppSelector((state) => state.notebook)
  const blockCount = useAppSelector((state) => state.blocks.items.length)
  const categoryCount = useAppSelector((state) => state.categories.items.length)

  const [newMemberName, setNewMemberName] = useState('')
  const [titleError, setTitleError] = useState('')
  const [confirmResetOpen, setConfirmResetOpen] = useState(false)

  const handleMetaChange = (field) => (e) => {
    if (field === 'title' && titleError) {
      setTitleError('')
    }
    dispatch(updateNotebookMeta({ [field]: e.target.value }))
  }

  const handleAddMember = (e) => {
    e?.preventDefault()
    const trimmed = newMemberName.trim()
    if (!trimmed) return
    dispatch(addMember(trimmed))
    setNewMemberName('')
  }

  const handleContinue = () => {
    if (!notebook.title.trim()) {
      setTitleError('Notebook title is required before continuing.')
      return
    }
    dispatch(setActiveView('editor'))
  }

  const hasContent = blockCount > 0 || categoryCount > 0 || notebook.members.length > 0

  return (
    <div className="flex-1 overflow-y-auto bg-neutral-50/70 px-4 py-8">
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-neutral-900">
            Notebook Setup
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Configure your competitive programming reference notebook metadata and team details for
            the cover page. Only the notebook title is required.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Notebook Information</CardTitle>
            <CardDescription>
              Displayed on the generated PDF cover page when enabled.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="nb-title">
                Notebook Title <span className="text-red-600">*</span>
              </Label>
              <Input
                id="nb-title"
                value={notebook.title}
                onChange={handleMetaChange('title')}
                placeholder="e.g., ICPC World Finals Reference Notebook"
              />
              {titleError && <p className="text-xs text-red-600">{titleError}</p>}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="nb-team">Team Name</Label>
                <Input
                  id="nb-team"
                  value={notebook.teamName}
                  onChange={handleMetaChange('teamName')}
                  placeholder="e.g., Runtime Terror"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="nb-university">University / Organization</Label>
                <Input
                  id="nb-university"
                  value={notebook.university}
                  onChange={handleMetaChange('university')}
                  placeholder="e.g., State University"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="nb-contest">Contest Name</Label>
                <Input
                  id="nb-contest"
                  value={notebook.contestName}
                  onChange={handleMetaChange('contestName')}
                  placeholder="e.g., ICPC Regional Contest 2026"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="nb-date">Date</Label>
                <Input
                  id="nb-date"
                  type="date"
                  value={notebook.createdAt}
                  onChange={handleMetaChange('createdAt')}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="nb-coach">Coach</Label>
              <Input
                id="nb-coach"
                value={notebook.coach}
                onChange={handleMetaChange('coach')}
                placeholder="Optional coach name"
              />
            </div>

            <Separator className="my-2" />

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-neutral-500" />
                  <Label>Team Members</Label>
                </div>
                <span className="text-xs text-neutral-500">
                  {notebook.members.length} {notebook.members.length === 1 ? 'member' : 'members'}
                </span>
              </div>

              <form onSubmit={handleAddMember} className="flex gap-2">
                <Input
                  aria-label="New team member name"
                  value={newMemberName}
                  onChange={(e) => setNewMemberName(e.target.value)}
                  placeholder="Add team member name..."
                />
                <Button type="submit" variant="outline" disabled={!newMemberName.trim()}>
                  <Plus className="h-4 w-4" />
                  Add
                </Button>
              </form>

              {notebook.members.length > 0 && (
                <ul className="space-y-2">
                  {notebook.members.map((member, index) => (
                    <li key={member.id} className="flex items-center gap-2">
                      <span className="w-5 text-right text-xs text-neutral-400">
                        {index + 1}.
                      </span>
                      <Input
                        aria-label={`Team member ${index + 1}`}
                        value={member.name}
                        onChange={(e) =>
                          dispatch(updateMember({ id: member.id, name: e.target.value }))
                        }
                        placeholder="Member name"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove ${member.name || 'member'}`}
                        onClick={() => dispatch(removeMember(member.id))}
                        className="text-neutral-500 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (hasContent) {
                setConfirmResetOpen(true)
              } else {
                dispatch(resetNotebook())
              }
            }}
          >
            <RotateCcw className="h-4 w-4" />
            New Blank Notebook
          </Button>

          <Button type="button" onClick={handleContinue}>
            <span>Continue to Editor</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmResetOpen}
        onOpenChange={setConfirmResetOpen}
        title="Start a new blank notebook?"
        description="This will clear all current blocks, categories, and team details in this session."
        confirmLabel="Reset Notebook"
        onConfirm={() => dispatch(resetNotebook())}
      />
    </div>
  )
}
