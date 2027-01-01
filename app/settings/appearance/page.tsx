import StoreAppearance from '@/components/StoreAppearance'

export default function SettingsAppearancePage() {
  return (
    <div className="p-6">
      <StoreAppearance backHref="/settings" framed={false} />
    </div>
  )
}
