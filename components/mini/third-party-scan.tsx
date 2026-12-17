'use client'

import { useEffect, useRef, useState } from 'react'
import { Barcode, ScanLine } from 'lucide-react'

export const sampleProjects: Record<string, string> = { DG260001: 'full', DG260002: 'cardio' }
type Detector = new () => { detect(video: HTMLVideoElement): Promise<{ rawValue: string }[]> }

export function ThirdPartyScan({ code, recognized, onRecognize, onEdit, onHelp }: { code: string; recognized: string; onRecognize: (code: string) => void; onEdit: (code: string) => void; onHelp: () => void }) {
  const [manual, setManual] = useState(false)
  const [hint, setHint] = useState('')
  const [camera, setCamera] = useState(false)
  const video = useRef<HTMLVideoElement>(null)
  const handler = useRef(onRecognize)
  useEffect(() => { handler.current = onRecognize }, [onRecognize])
  useEffect(() => {
    if (!camera) return
    let cancelled = false
    let stream: MediaStream | undefined
    let timer = 0
    const run = async () => {
      try {
        const NativeDetector = (window as Window & { BarcodeDetector?: Detector }).BarcodeDetector
        if (!NativeDetector) { setHint('当前浏览器不支持扫码，请手动输入编码。'); setManual(true); setCamera(false); return }
        const detector = new NativeDetector()
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
        if (cancelled || !video.current) { stream.getTracks().forEach(t => t.stop()); return }
        const el = video.current
        el.srcObject = stream
        await el.play()
        const scan = async () => {
          if (cancelled) return
          try {
            const result = await detector.detect(el)
            if (cancelled) return
            if (result[0]) { handler.current(result[0].rawValue); setCamera(false); return }
            timer = window.setTimeout(scan, 300)
          } catch { if (!cancelled) { setHint('识别失败，请手动输入或联系客服'); setCamera(false) } }
        }
        await scan()
      } catch { if (!cancelled) { setHint('请开启摄像头权限，或手动输入样本编码。'); setCamera(false) } }
    }
    void run()
    return () => { cancelled = true; clearTimeout(timer); stream?.getTracks().forEach(t => t.stop()) }
  }, [camera])
  return <section className="rounded-2xl bg-card p-4 text-card-foreground">
    <h2 className="text-heading font-semibold">识别采样盒</h2><p className="mt-1 text-note text-muted-foreground">将盒身标签上的条码放入取景框。</p>
    <div className="relative my-4 flex h-40 items-center justify-center overflow-hidden rounded-xl bg-muted text-primary">
      {camera ? <video ref={video} muted playsInline className="h-full w-full object-cover" /> : <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-primary/50 px-9 py-4"><Barcode size={56} strokeWidth={1} aria-hidden="true" /><span className="font-mono text-caption tracking-widest">{code || 'DG260001'}</span></div>}
    </div>
    <button type="button" onClick={() => { setHint(''); setCamera(!camera) }} className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary font-medium text-primary-foreground"><ScanLine size={18} />{camera ? '停止扫码' : '开启摄像头扫码'}</button>
    <div className="mt-3 flex justify-between text-note text-primary"><button onClick={() => {setCamera(false); setManual(true)}}>手动输入编码</button><button onClick={onHelp}>联系客服</button></div>
    {manual && <form className="mt-4 flex gap-2" onSubmit={e => {e.preventDefault(); setHint(''); onRecognize(code)}}><input aria-label="样本编码" placeholder="输入盒身样本编码" maxLength={64} value={code} onChange={e => onEdit(e.target.value)} className="h-10 min-w-0 flex-1 rounded-lg border border-border px-2" /><button className="text-primary">识别</button></form>}
    {hint && <p role="status" className="mt-2 text-caption">{hint}</p>}
    {recognized && <p role="status" className="mt-3 rounded-lg bg-secondary p-3 text-note text-secondary-foreground">已识别：{recognized}<br />样本编码：{code}</p>}
    <div className="mt-4 border-t border-border pt-3 text-caption text-muted-foreground">原型体验 · 无需真实采样盒 <button className="ml-1 text-primary underline" onClick={() => {setCamera(false); setHint(''); onRecognize('DG260001')}}>使用示例编码</button></div>
  </section>
}
