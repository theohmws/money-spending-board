import { Alert } from '@/components/ui/alert';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MoneyInput } from '@/components/ui/money-input';
import type { useSpendingBoard } from '@/hooks/useSpendingBoard';

type Props = Pick<
  ReturnType<typeof useSpendingBoard>,
  | 't'
  | 'showProfile'
  | 'closeProfile'
  | 'profileForm'
  | 'onProfileNameChange'
  | 'onProfileIncomeChange'
  | 'avatarSwatches'
  | 'accountPhotoUrl'
  | 'selectAvatarPhoto'
  | 'saveProfile'
  | 'profileSaveError'
>;

export const ProfileModal = ({
  t,
  showProfile,
  closeProfile,
  profileForm,
  onProfileNameChange,
  onProfileIncomeChange,
  avatarSwatches,
  accountPhotoUrl,
  selectAvatarPhoto,
  saveProfile,
  profileSaveError,
}: Props) => {
  const photoSelected =
    !!accountPhotoUrl && profileForm.avatarSource !== 'color';

  return (
    <Dialog
      open={showProfile}
      onOpenChange={(open) => {
        if (!open) closeProfile();
      }}
    >
      <DialogContent closeLabel={t.closeLabel}>
        <DialogHeader>
          <DialogTitle>{t.editProfile}</DialogTitle>
        </DialogHeader>

        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            saveProfile();
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="profile-name">{t.name}</Label>
            <Input
              id="profile-name"
              type="text"
              autoComplete="name"
              value={profileForm.name}
              onChange={(e) => onProfileNameChange(e.target.value)}
              placeholder={t.namePlaceholder}
              className="h-11"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="profile-income">{t.monthlyIncome}</Label>
            <MoneyInput
              id="profile-income"
              value={profileForm.monthlyIncome}
              onValueChange={onProfileIncomeChange}
              placeholder={t.incomePlaceholder}
              aria-describedby="profile-income-hint"
              className="h-11"
            />
            <div
              id="profile-income-hint"
              className="text-xs text-muted-foreground"
            >
              {t.monthlyIncomeHint}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="text-sm font-medium leading-none">
              {accountPhotoUrl ? t.profilePicture : t.avatarColor}
            </div>
            <div className="-ml-1.5 flex">
              {accountPhotoUrl && (
                <button
                  type="button"
                  aria-label={t.googlePhoto}
                  aria-pressed={photoSelected}
                  onClick={selectAvatarPhoto}
                  className="flex size-11 items-center justify-center rounded-full outline-none focus-visible:ring focus-visible:ring-ring/50"
                >
                  <Avatar
                    color={profileForm.avatarColor}
                    initial="G"
                    photoUrl={accountPhotoUrl}
                    className={`size-8 border-2 border-popover text-sm ${
                      photoSelected ? 'ring-2 ring-primary' : ''
                    }`}
                  />
                </button>
              )}
              {avatarSwatches.map((swatch, i) => (
                <button
                  key={swatch.color}
                  type="button"
                  aria-label={`${t.avatarColor} ${i + 1}`}
                  aria-pressed={swatch.selected && !photoSelected}
                  onClick={swatch.onSelect}
                  className="flex size-11 items-center justify-center rounded-full outline-none focus-visible:ring focus-visible:ring-ring/50"
                >
                  <span
                    className="size-8 rounded-full border-2 border-popover"
                    style={{
                      background: swatch.color,
                      boxShadow:
                        swatch.selected && !photoSelected
                          ? `0 0 0 2px ${swatch.color}`
                          : undefined,
                    }}
                  />
                </button>
              ))}
            </div>
          </div>

          {profileSaveError && (
            <Alert variant="destructive">{profileSaveError}</Alert>
          )}

          <Button type="submit" size="lg" className="h-11">
            {t.saveProfileBtn}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};
