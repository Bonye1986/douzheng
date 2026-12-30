import type { Metadata } from 'next'
import { DemoApp } from '@/components/design/demo-app'

export const metadata: Metadata = {
  title: '药问基因 | 真机预览 375×812',
  description: '以 375×812 真机分辨率直接体验小程序完整流程',
}

export default function DevicePreviewPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-muted">
      <div
        role="region"
        aria-label="小程序真机预览"
        className="relative h-dvh w-screen overflow-hidden bg-background min-[431px]:h-[812px] min-[431px]:w-[375px] min-[431px]:shadow-sm min-[431px]:ring-1 min-[431px]:ring-border"
      >
        <DemoApp skipLogin />
      </div>
    </main>
  )
}
