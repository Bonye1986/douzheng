'use client'

import { useEffect, useRef, useState, type ComponentProps } from 'react'
import { AiChatScreen, type ChatRequest } from '@/components/mini/ai-chat-screen'
import { TabBar, type TabKey } from '@/components/mini/tab-bar'
import { TabPlaceholderScreen } from '@/components/mini/tab-placeholder-screen'
import { ServicesScreen } from '@/components/mini/services-screen'
import { TestsScreen } from '@/components/mini/tests-screen'
import type { CartItem } from '@/components/mini/cart-screen'
import type { CheckoutLine } from '@/components/mini/checkout-screen'
import { MineScreen } from '@/components/mini/mine-screen'
import { FloatingAiButton } from '@/components/mini/floating-ai-button'
import { ExamineeManageScreen } from '@/components/mini/examinee-manage-screen'
import { MedicationReminderScreen } from '@/components/mini/medication-reminder-screen'
import { HealthManageScreen } from '@/components/mini/health-manage-screen'
import { LoginRequiredDialog } from '@/components/mini/login-required-dialog'
import { RealNameGuideDialog } from '@/components/mini/realname-guide-dialog'
import { AccountSettingsScreen } from '@/components/mini/account-settings-screen'
import { useSelfVerified } from '@/components/mini/examinee-store'
import { KnowledgeScreen, type ArticleKind } from '@/components/mini/knowledge-screen'
import type { SurveyAnswers } from '@/components/mini/survey-screen'
import {
  serviceCategories,
  type ServiceCategoryId,
} from '@/components/mini/services-data'
import { cn } from '@/lib/utils'

export function HomeFlow({
  initialTab = 'home',
  initialDetailId,
  initialCart,
  initialCartOpen,
  initialCheckout,
  initialExamineeFormOpen,
  initialCheckoutResult,
  initialLoginPrompt,
  initialKnowledge,
  initialQuiz,
  initialSurvey,
  initialSurveyAnswers,
  initialServiceSection,
  loggedIn = true,
  onRequireLogin,
  showRealNamePrompt = false,
  ai,
  initialHealth,
}: {
  /** 直接打开健康管理页（用于画板展示其各状态） */
  initialHealth?: Omit<ComponentProps<typeof HealthManageScreen>, 'onBack'>
  /** 首页内嵌 AI 对话的初始状态（用于画板展示首页版式下的各 AI 状态） */
  ai?: Pick<
    ComponentProps<typeof AiChatScreen>,
    'initialMode' | 'initialTesteeId' | 'initialQuestion' | 'initialSheetOpen' | 'initialDrawerOpen' | 'initialSharing'
  >
  /** 登录成功后进入首页时检查实名状态，未认证则弹窗引导 */
  showRealNamePrompt?: boolean
  /** Pre-filled answers so the article shows the 问卷 as already submitted. */
  initialSurveyAnswers?: SurveyAnswers
  /** 'list' opens 知识科普 list; an article id opens that article directly. */
  initialKnowledge?: string
  /** 'list' opens 互动问答 list; an article id opens that article directly. */
  initialQuiz?: string
  /** With initialQuiz set to an article id, opens that article's 问卷. */
  initialSurvey?: boolean
  initialServiceSection?: 'quiz'
  loggedIn?: boolean
  onRequireLogin?: () => void
  initialTab?: TabKey
  initialDetailId?: string
  initialCart?: CartItem[]
  initialCartOpen?: boolean
  initialCheckout?: CheckoutLine[]
  initialExamineeFormOpen?: boolean
  initialCheckoutResult?: 'paying' | 'paid' | 'unpaid'
  initialLoginPrompt?: string
}) {
  const [tab, setTab] = useState<TabKey>(initialTab)
  const [request, setRequest] = useState<ChatRequest | null>(null)
  const [subPage, setSubPage] = useState<'examinee' | 'reminder' | 'health' | null>(initialHealth ? 'health' : null)
  const [loginPrompt, setLoginPrompt] = useState<string | null>(initialLoginPrompt ?? null)
  const selfVerified = useSelfVerified()
  const [realNamePrompt, setRealNamePrompt] = useState(showRealNamePrompt && loggedIn && !selfVerified)
  const [verifyOpen, setVerifyOpen] = useState(false)
  const initialArticleEntry = initialQuiz ?? initialKnowledge
  const [knowledgeEntry, setKnowledgeEntry] = useState<{
    key: number
    kind: ArticleKind
    articleId?: string
    survey?: boolean
  } | null>(
    initialArticleEntry
      ? {
          key: 0,
          kind: initialQuiz ? 'quiz' : 'knowledge',
          articleId: initialArticleEntry === 'list' ? undefined : initialArticleEntry,
          survey: initialSurvey,
        }
      : null,
  )
  // Remounting TestsScreen via key lets it re-read the requested detail id when entered from 服务.
  const [testEntry, setTestEntry] = useState<{ key: number; detailId?: string }>({
    key: 0,
    detailId: initialDetailId,
  })

  // 各 tab 内部自行管理二级页状态，这里统一按 data-subpage 标记判断，避免逐个页面回传状态。
  const contentRef = useRef<HTMLDivElement>(null)
  const [subPageOpen, setSubPageOpen] = useState(false)
  useEffect(() => {
    const el = contentRef.current
    if (!el) return
    const check = () => setSubPageOpen(el.querySelector('[data-subpage]') !== null)
    check()
    const observer = new MutationObserver(check)
    observer.observe(el, { childList: true, subtree: true })
    return () => observer.disconnect()
  }, [])

  const openTests = (detailId?: string) => {
    setTestEntry({ key: Date.now(), detailId })
    setTab('test')
  }

  // 首页即 AI 页：其它页面的 AI 入口直接切回首页对话，不再叠加跳转页。
  const openChat = (question?: string) => {
    if (question) setRequest({ question, id: Date.now() })
    setTab('home')
  }

  const handleCategory = (id: ServiceCategoryId) => {
    const category = serviceCategories.find((c) => c.id === id)
    if (category?.requiresLogin && !loggedIn) {
      setLoginPrompt(category.label)
      return
    }
    if (id === 'tests') openTests()
    else if (id === 'knowledge') setKnowledgeEntry({ key: Date.now(), kind: 'knowledge' })
    else if (id === 'health') setSubPage('health')
    else if (id === 'remind') setSubPage('reminder')
  }

  return (
    <div className="relative flex h-full flex-col overflow-hidden">
      <div ref={contentRef} className="relative min-h-0 flex-1">
        <div className={cn('h-full', tab !== 'home' && 'hidden')}>
          <AiChatScreen {...ai} embedded request={request} active={tab === 'home'} />
        </div>
        {tab === 'home' ? null : tab === 'service' ? (
          <ServicesScreen
            onOpenChat={openChat}
            onCategory={handleCategory}
            onOpenTest={(id) => openTests(id)}
            onViewAllTests={() => openTests()}
            onOpenArticle={(id) => setKnowledgeEntry({ key: Date.now(), kind: 'knowledge', articleId: id })}
            onViewAllArticles={() => setKnowledgeEntry({ key: Date.now(), kind: 'knowledge' })}
            onOpenQuizArticle={(id) => setKnowledgeEntry({ key: Date.now(), kind: 'quiz', articleId: id })}
            onViewAllQuiz={() => setKnowledgeEntry({ key: Date.now(), kind: 'quiz' })}
            initialSection={initialServiceSection}
          />
        ) : tab === 'test' ? (
          <TestsScreen
            key={testEntry.key}
            initialDetailId={testEntry.detailId}
            initialCart={initialCart}
            initialCartOpen={initialCartOpen}
            initialCheckout={initialCheckout}
            initialExamineeFormOpen={initialExamineeFormOpen}
            initialCheckoutResult={initialCheckoutResult}
          />
        ) : tab === 'me' ? (
          <MineScreen
            onOpenTests={() => openTests()}
            loggedIn={loggedIn}
            onRequireLogin={setLoginPrompt}
            onOpenChat={openChat}
          />
        ) : (
          <TabPlaceholderScreen tab={tab} />
        )}
      </div>
      {!subPageOpen && <TabBar active={tab} onSelect={setTab} />}
      {tab !== 'home' && <FloatingAiButton onClick={() => openChat()} />}

      {subPage === 'examinee' && <ExamineeManageScreen onBack={() => setSubPage(null)} />}
      {subPage === 'reminder' && <MedicationReminderScreen onBack={() => setSubPage(null)} />}
      {subPage === 'health' && <HealthManageScreen {...initialHealth} onBack={() => setSubPage(null)} />}
      {knowledgeEntry && (
        <KnowledgeScreen
          key={knowledgeEntry.key}
          kind={knowledgeEntry.kind}
          initialSurveyOpen={knowledgeEntry.survey}
          initialSurveyAnswers={knowledgeEntry.key === 0 ? initialSurveyAnswers : undefined}
          initialArticleId={knowledgeEntry.articleId}
            onBack={() => setKnowledgeEntry(null)}
        />
      )}

      {realNamePrompt && !selfVerified && (
        <RealNameGuideDialog
          desc="登录成功！完成本人实名认证后，即可将本人设为受检人并添加家人，用于下单检测与报告归档。"
          skipLabel="跳过"
          onVerify={() => {
            setRealNamePrompt(false)
            setVerifyOpen(true)
          }}
          onSkip={() => setRealNamePrompt(false)}
        />
      )}

      {verifyOpen && (
        <div className="absolute inset-0 z-50">
          <AccountSettingsScreen initialView="verify" onBack={() => setVerifyOpen(false)} />
        </div>
      )}

      {loginPrompt && (
        <LoginRequiredDialog
          feature={loginPrompt}
          onCancel={() => setLoginPrompt(null)}
          onLogin={() => {
            setLoginPrompt(null)
            onRequireLogin?.()
          }}
        />
      )}
    </div>
  )
}
