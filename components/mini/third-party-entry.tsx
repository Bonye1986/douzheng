'use client'

import { useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { SubPage } from './sub-page'
import { ThirdPartyScan, sampleProjects } from './third-party-scan'
import { testServices } from './tests-data'
import { genderLabel, type Examinee } from './checkout-data'
import { useExaminees, isSelfVerified, selfDraft, verifySharedSelf } from './examinee-store'
import { ExamineeVerifyScreen } from './examinee-verify-screen'
import { ExamineeFormScreen } from './examinee-form-screen'
import { CustomerServiceScreen } from './customer-service-screen'
import { ConsentReaderScreen } from './consent-reader-screen'

export type EntryStage = 'scan' | 'form' | 'result'
export type EntryReceipt = { orderNo: string; code: string; project: string; name: string; signedAt: string }
const projects = testServices.filter(p => !p.offShelf)
export const demoReceipt: EntryReceipt = { orderNo: 'JD202612140001', code: 'DG260001', project: projects[0].name, name: '王建国', signedAt: '2026-12-14 10:30' }
const field = 'mt-1 block h-11 w-full rounded-lg border border-border bg-background px-3 text-body text-foreground'
const action = 'h-11 w-full rounded-full bg-primary text-body font-medium text-primary-foreground disabled:opacity-50'

export function ThirdPartyEntry({ initialStage, initialReceipt = demoReceipt, resultStatus = '待寄样', receipts, onCreated, onBack }: { initialReceipt?: EntryReceipt; resultStatus?: string; initialStage: EntryStage; receipts: EntryReceipt[]; onCreated: (receipt: EntryReceipt) => void; onBack: () => void }) {
  const [stage, setStage] = useState(initialStage)
  const [people] = useExaminees()
  const [extra, setExtra] = useState<Examinee[]>([])
  const all = [...people, ...extra]
  const self = people.find(p => p.relation === '本人')
  const [personId, setPersonId] = useState(self?.id ?? 'self')
  const person = all.find(p => p.id === personId) ?? self
  const [phone, setPhone] = useState('')
  const [code, setCode] = useState(initialStage === 'scan' ? '' : demoReceipt.code)
  const [recognized, setRecognized] = useState(initialStage === 'scan' ? '' : projects[0].id)
  const [project, setProject] = useState(recognized)
  const [order, setOrder] = useState('')
  const [signed, setSigned] = useState('')
  const [error, setError] = useState('')
  const [overlay, setOverlay] = useState<'help' | 'read' | 'add' | 'verify' | null>(null)
  const [receipt, setReceipt] = useState(initialReceipt)
  const verified = isSelfVerified(people)
  function recognize(raw: string) {
    const value = raw.trim().toUpperCase(); setCode(value); setSigned('')
    const id = Object.hasOwn(sampleProjects, value) ? sampleProjects[value] : ''
    const used = receipts.some(r => r.code === value)
    setRecognized(used ? '' : id); setProject(used ? '' : id)
    setError(used ? '该样本编码已绑定，请核对采样盒。' : id ? '' : '识别失败，请手动输入或联系客服')
  }
  function submit() {
    if (!verified || !person?.idNo && !person?.idCard) return setError('请先完成实名认证')
    if (!person || !order.trim() || !project || !recognized || !signed || !(person.phone || /^1\d{10}$/.test(phone))) return setError('请填写完整并勾选检测知情同意书')
    if (receipts.some(r => r.orderNo === order.trim())) return setError('该订单已录入，请勿重复提交')
    if (receipts.some(r => r.code === code)) return setError('该样本编码已绑定')
    const record = { orderNo: order.trim(), code, project: projects.find(p => p.id === project)!.name, name: person.name, signedAt: signed }
    onCreated(record); setReceipt(record); setError(''); setStage('result')
  }
  const back = () => { if (stage === 'form') { setStage('scan'); setError('') } else onBack() }
  return <SubPage title={stage === 'result' ? '三方订单详情' : '三方订单录入'} titleId="third-entry-title" onBack={back}>
    <div className="min-h-0 flex-1 overflow-y-auto p-3">
      {stage !== 'result' && <div className="mb-3 rounded-xl bg-secondary px-4 py-3 text-note text-secondary-foreground"><strong>{stage === 'scan' ? '1 / 2　扫样本编码' : '2 / 2　填写订单信息'}</strong><p className="mt-1 text-caption">仅限三方平台购买的检测服务，无需再次付款。</p></div>}
      {!verified && stage !== 'result' ? <section className="rounded-xl bg-card p-4"><h2 className="font-semibold">请先完成实名认证</h2><p className="my-3 text-note">完成本人认证后即可录入三方订单。</p><button className={action} onClick={() => setOverlay('verify')}>去实名认证</button></section> : stage === 'scan' ? <ThirdPartyScan code={code} recognized={projects.find(p => p.id === recognized)?.name ?? ''} onRecognize={recognize} onEdit={v => {setCode(v); setRecognized(''); setSigned(''); setError('')}} onHelp={() => setOverlay('help')} /> : stage === 'form' ? <div className="flex flex-col gap-3">
        <section className="flex flex-col gap-3 rounded-2xl bg-card p-4 text-note text-card-foreground"><h2 className="text-body font-semibold">购买信息</h2>
          <label>购买平台<select className={field}><option>京东</option></select></label>
          <label>三方订单号<input className={field} maxLength={64} value={order} placeholder="请输入京东订单号" onChange={e => {setOrder(e.target.value); setSigned(''); setError('')}} /></label>
          <label>检测项目<select className={field} value={project} onChange={e => {setProject(e.target.value); setSigned('')}}>{projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label><p className="text-caption text-muted-foreground">样本编码：{code} · 以所选项目为准</p>
        </section>
        <section className="flex flex-col gap-2 rounded-2xl bg-card p-4 text-note text-card-foreground"><div className="flex justify-between"><label htmlFor="third-person" className="text-body font-semibold">受检人信息</label><button className="text-primary" onClick={() => setOverlay('add')}>临时添加</button></div><select id="third-person" className={field} value={person?.id ?? ''} onChange={e => {setPersonId(e.target.value); setPhone(''); setSigned('')}}>{all.map(p => <option key={p.id} value={p.id}>{p.name}（{p.relation}）</option>)}</select>
          {person && <p className="text-caption text-muted-foreground">{genderLabel[person.gender]} · 身份证：{person.idCard || person.idNo || '未认证'}{person.phone && ` · 电话：${person.phone.replace(/^(\d{3})\d{4}/,'$1****')}`}</p>}
          {!person?.phone && <label>联系电话<input type="tel" className={field} value={phone} maxLength={11} onChange={e => {setPhone(e.target.value); setSigned('')}} /></label>}
        </section>
        <label className="flex items-center gap-2 rounded-xl bg-card p-3 text-note"><input type="checkbox" checked={!!signed} onChange={() => {if (signed) setSigned(''); else if (!order.trim()) setError('请先填写三方订单号'); else setOverlay('read')}} />阅读并同意《检测知情同意书》</label>
      </div> : <section className="rounded-2xl bg-card p-4 text-card-foreground"><CheckCircle2 className="size-8 text-primary" /><h2 className="mt-2 text-heading font-semibold">{resultStatus}</h2><p className="mb-4 text-note text-muted-foreground">{resultStatus === '待寄样' ? '样本已绑定，请按采样盒指引采样后寄回。' : '已预约寄样，等待实验室收样。'}</p><dl className="flex flex-col gap-3 text-note">{[['订单来源','三方电商'],['购买平台','京东'],['三方订单号',receipt.orderNo],['支付方式','三方电商平台支付'],['检测项目',receipt.project],['样本编码',receipt.code],['受检人',receipt.name]].map(([k,v]) => <div key={k} className="flex justify-between gap-3"><dt className="shrink-0 text-muted-foreground">{k}</dt><dd className="break-all text-right">{v}</dd></div>)}</dl><button className="mt-4 text-note text-primary" onClick={() => setOverlay('read')}>查看已签署的检测知情同意书</button><p className="mt-4 border-t border-border pt-3 text-caption text-muted-foreground">售后请回原购买平台处理。</p></section>}
      {error && <p role="alert" className="mt-3 text-note text-destructive">{error}</p>}
    </div>
    {verified && stage !== 'result' && <div className="border-t border-border bg-card p-3"><button disabled={stage === 'scan' ? !recognized : !signed} className={action} onClick={() => stage === 'scan' ? (setStage('form'), setError('')) : submit()}>{stage === 'scan' ? '下一步：填写订单信息' : '提交建单并绑定样本'}</button></div>}
    {overlay === 'help' && <CustomerServiceScreen onBack={() => setOverlay(null)} />}
    {overlay === 'verify' && <ExamineeVerifyScreen self={self ?? selfDraft} onBack={() => setOverlay(null)} onVerified={p => {verifySharedSelf(p); setPersonId(p.id); setOverlay(null)}} />}
    {overlay === 'add' && <ExamineeFormScreen hasSelf onBack={() => setOverlay(null)} onSave={p => {setExtra(prev => [...prev,p]); setPersonId(p.id); setPhone(''); setSigned(''); setOverlay(null)}} />}
    {overlay === 'read' && <ConsentReaderScreen readOnly={stage === 'result'} signedAt={receipt.signedAt} purchase={{platform:'京东', orderNo: stage === 'result' ? receipt.orderNo : order.trim()}} onBack={() => setOverlay(null)} onAgree={() => {setSigned(new Date().toLocaleString('zh-CN')); setError(''); setOverlay(null)}} />}
  </SubPage>
}
