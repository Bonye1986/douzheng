import type { Metadata } from 'next'
import { DevicePreview } from '@/components/design/device-preview'

export const metadata: Metadata = {
  title: '药问基因 | 真机预览 375×812',
  description: '以 375×812 真机分辨率直接体验小程序完整流程',
}

export default function DevicePreviewPage() {
  return <DevicePreview />
}
