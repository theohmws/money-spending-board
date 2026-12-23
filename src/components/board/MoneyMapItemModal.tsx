import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input, NativeSelect, Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MoneyInput } from '@/components/ui/money-input';
import { Switch } from '@/components/ui/switch';
import type { useMoneyMap } from '@/hooks/useMoneyMap';
import type { MoneyMapCategory } from '@/utils/moneyMap';
import { hasBeneficiary, MONEY_MAP_CATEGORIES } from '@/utils/moneyMap';

type Props = Pick<
  ReturnType<typeof useMoneyMap>,
  | 'mt'
  | 'form'
  | 'isEditing'
  | 'onFormChange'
  | 'closeForm'
  | 'saveItem'
  | 'isSaving'
  | 'nameMissing'
  | 'formError'
> & { isOnline: boolean; offlineMessage: string };

export const MoneyMapItemModal = ({
  mt,
  form,
  isEditing,
  onFormChange,
  closeForm,
  saveItem,
  isSaving,
  nameMissing,
  formError,
  isOnline,
  offlineMessage,
}: Props) => {
  const error = isOnline ? formError : offlineMessage;
  return (
    <Dialog
      open={form !== null}
      onOpenChange={(open) => {
        if (!open) closeForm();
      }}
    >
      <DialogContent closeLabel={mt.close}>
        <DialogHeader>
          <DialogTitle>{isEditing ? mt.editTitle : mt.addTitle}</DialogTitle>
        </DialogHeader>

        {form && (
          <form
            noValidate
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              saveItem();
            }}
          >
            <p className="text-xs leading-relaxed text-muted-foreground">
              {mt.privacyNote}
            </p>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="map-category">{mt.category}</Label>
              <NativeSelect
                id="map-category"
                value={form.category}
                onChange={(e) =>
                  onFormChange({ category: e.target.value as MoneyMapCategory })
                }
                className="h-10"
              >
                {MONEY_MAP_CATEGORIES.map((id) => (
                  <option key={id} value={id}>
                    {mt.categories[id]}
                  </option>
                ))}
              </NativeSelect>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="map-name">{mt.name}</Label>
              <Input
                id="map-name"
                maxLength={200}
                value={form.name}
                onChange={(e) => onFormChange({ name: e.target.value })}
                placeholder={mt.namePlaceholder}
                aria-invalid={nameMissing}
                aria-describedby={nameMissing ? 'map-name-error' : undefined}
                className="h-10"
              />
              {nameMissing && (
                <div
                  id="map-name-error"
                  role="alert"
                  className="text-sm text-destructive"
                >
                  {mt.nameMissing}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="map-detail">{mt.detail}</Label>
              <Input
                id="map-detail"
                maxLength={1000}
                value={form.detail}
                onChange={(e) => onFormChange({ detail: e.target.value })}
                placeholder={mt.detailPlaceholder}
                className="h-10"
              />
            </div>

            {form.category !== 'contact' && (
              <>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="map-value">{mt.value}</Label>
                  <MoneyInput
                    id="map-value"
                    maxLength={15}
                    value={form.value}
                    onValueChange={(value) => onFormChange({ value })}
                    placeholder="0"
                    className="h-10"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="map-docs">{mt.docs}</Label>
                  <Input
                    id="map-docs"
                    maxLength={1000}
                    value={form.docs_location}
                    onChange={(e) =>
                      onFormChange({ docs_location: e.target.value })
                    }
                    placeholder={mt.docsPlaceholder}
                    className="h-10"
                  />
                </div>
              </>
            )}

            {hasBeneficiary(form.category) && (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="map-beneficiary">{mt.beneficiary}</Label>
                <Input
                  id="map-beneficiary"
                  maxLength={200}
                  value={form.beneficiary}
                  onChange={(e) =>
                    onFormChange({ beneficiary: e.target.value })
                  }
                  placeholder={mt.beneficiaryPlaceholder}
                  className="h-10"
                />
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="map-todo">{mt.todo}</Label>
              <Textarea
                id="map-todo"
                maxLength={2000}
                value={form.todo}
                onChange={(e) => onFormChange({ todo: e.target.value })}
                placeholder={mt.todoPlaceholder}
              />
            </div>

            {form.category !== 'contact' && (
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="map-told">{mt.told}</Label>
                <Switch
                  id="map-told"
                  checked={form.family_told}
                  onCheckedChange={(checked) =>
                    onFormChange({ family_told: checked })
                  }
                />
              </div>
            )}

            {error && <Alert variant="destructive">{error}</Alert>}

            <Button type="submit" size="lg" disabled={!isOnline || isSaving}>
              {isSaving ? mt.saving : mt.save}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};
