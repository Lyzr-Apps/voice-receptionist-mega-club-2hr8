'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { KnowledgeBaseUpload } from '@/components/KnowledgeBaseUpload'
import { FiPhone, FiPhoneOff, FiMic, FiMicOff, FiClock, FiMessageSquare, FiSettings, FiSearch, FiChevronRight, FiUser, FiActivity, FiGrid, FiPhoneIncoming, FiPhoneMissed, FiVolume2, FiPlus, FiTrash2, FiSave, FiCheck, FiGlobe, FiInfo, FiDatabase, FiEye } from 'react-icons/fi'

// ====== Constants ======
const AGENT_ID = '699c670b76936a48c5f9c59f'
const RAG_ID = '699c66f0b45a5c2df18d3dd2'

// ====== Types ======
interface CallRecord {
  id: string
  callerName: string
  phone: string
  time: string
  date: string
  duration: string
  status: 'answered' | 'missed' | 'message'
  summary: string
  transcript: string
  messageTaken: boolean
  callbackNumber: string
  reason: string
}

interface TranscriptEntry {
  role: 'user' | 'agent'
  text: string
  timestamp: Date
}

interface FAQ {
  id: string
  question: string
  answer: string
}

interface TeamMember {
  id: string
  name: string
  department: string
  extension: string
}

// ====== ErrorBoundary ======
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ====== Markdown Renderer ======
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

// ====== Mock Data ======
const MOCK_CALLS: CallRecord[] = [
  { id: '1', callerName: 'John Smith', phone: '(555) 123-4567', time: '2:34 PM', date: '2026-02-23', duration: '3:45', status: 'answered', summary: 'Asked about business hours and services', transcript: 'Agent: Hi, thanks for calling! How can I help?\nJohn: What are your hours?\nAgent: We are open Mon-Fri 9AM-5PM...', messageTaken: false, callbackNumber: '', reason: '' },
  { id: '2', callerName: 'Sarah Johnson', phone: '(555) 987-6543', time: '1:15 PM', date: '2026-02-23', duration: '5:12', status: 'message', summary: 'Left message for Dr. Williams about appointment rescheduling', transcript: 'Agent: Hi, thanks for calling! How can I help?\nSarah: I need to reach Dr. Williams...\nAgent: Dr. Williams is unavailable. Can I take a message?...', messageTaken: true, callbackNumber: '(555) 987-6543', reason: 'Appointment rescheduling' },
  { id: '3', callerName: 'Unknown Caller', phone: '(555) 000-0000', time: '11:30 AM', date: '2026-02-23', duration: '0:15', status: 'missed', summary: 'Call disconnected before answer', transcript: '', messageTaken: false, callbackNumber: '', reason: '' },
  { id: '4', callerName: 'Michael Brown', phone: '(555) 456-7890', time: '10:00 AM', date: '2026-02-23', duration: '2:30', status: 'answered', summary: 'Inquired about pricing for premium package', transcript: 'Agent: Good morning! How can I help?\nMichael: I want to know about your premium package pricing...', messageTaken: false, callbackNumber: '', reason: 'Pricing inquiry' },
  { id: '5', callerName: 'Emily Davis', phone: '(555) 321-0987', time: '9:45 AM', date: '2026-02-22', duration: '4:10', status: 'message', summary: 'Left message for accounting about invoice #1234', transcript: 'Agent: Hi, thanks for calling!\nEmily: Can I speak to accounting?...', messageTaken: true, callbackNumber: '(555) 321-0987', reason: 'Invoice inquiry' },
]

// ====== Sidebar Component ======
function Sidebar({
  activeSection,
  setActiveSection,
  receptionistActive,
  setReceptionistActive,
}: {
  activeSection: string
  setActiveSection: (s: string) => void
  receptionistActive: boolean
  setReceptionistActive: (v: boolean) => void
}) {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: FiGrid },
    { id: 'history', label: 'Call History', icon: FiClock },
    { id: 'settings', label: 'Settings', icon: FiSettings },
  ]

  return (
    <div className="w-64 min-h-screen flex flex-col border-r border-border/30 bg-[hsl(35,25%,90%)]">
      <div className="p-6 border-b border-border/20">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
            <FiPhone className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="font-serif text-lg font-semibold tracking-wide text-foreground">VoiceReceptionist</h1>
            <p className="text-xs text-muted-foreground tracking-wider uppercase">AI</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = activeSection === item.id
          return (
            <button
              key={item.id}
              onClick={() => setActiveSection(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${isActive ? 'bg-primary text-primary-foreground shadow-sm' : 'text-foreground/70 hover:bg-secondary hover:text-foreground'}`}
            >
              <Icon className="w-4 h-4" />
              <span className="tracking-wide">{item.label}</span>
            </button>
          )
        })}
      </nav>

      <div className="p-4 border-t border-border/20">
        <div className="flex items-center justify-between px-2">
          <div className="flex items-center gap-2">
            <div className={`w-2.5 h-2.5 rounded-full ${receptionistActive ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/40'}`} />
            <span className="text-xs font-medium text-foreground/70 tracking-wide">
              {receptionistActive ? 'Active' : 'Paused'}
            </span>
          </div>
          <Switch
            checked={receptionistActive}
            onCheckedChange={setReceptionistActive}
          />
        </div>
      </div>
    </div>
  )
}

// ====== Stat Card Component ======
function StatCard({ icon: Icon, label, value, accent }: { icon: React.ElementType; label: string; value: string; accent?: boolean }) {
  return (
    <Card className={`shadow-sm ${accent ? 'border-primary/30' : 'border-border/20'}`}>
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground tracking-wide uppercase mb-1">{label}</p>
            <p className="text-2xl font-serif font-semibold text-foreground">{value}</p>
          </div>
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${accent ? 'bg-primary/10 text-primary' : 'bg-secondary text-muted-foreground'}`}>
            <Icon className="w-5 h-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ====== Status Badge Component ======
function StatusBadge({ status }: { status: string }) {
  if (status === 'answered') {
    return <Badge className="bg-green-100 text-green-800 border-green-200 hover:bg-green-100">Answered</Badge>
  }
  if (status === 'missed') {
    return <Badge className="bg-red-100 text-red-800 border-red-200 hover:bg-red-100">Missed</Badge>
  }
  if (status === 'message') {
    return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200 hover:bg-yellow-100">Message</Badge>
  }
  return <Badge variant="secondary">{status}</Badge>
}

// ====== Dashboard Section ======
function DashboardSection({
  calls,
  callStatus,
  isMuted,
  transcript,
  isAgentThinking,
  startCall,
  endCall,
  toggleMute,
  setSelectedCall,
  sampleDataOn,
}: {
  calls: CallRecord[]
  callStatus: string
  isMuted: boolean
  transcript: TranscriptEntry[]
  isAgentThinking: boolean
  startCall: () => void
  endCall: () => void
  toggleMute: () => void
  setSelectedCall: (c: CallRecord) => void
  sampleDataOn: boolean
}) {
  const answeredCount = Array.isArray(calls) ? calls.filter(c => c.status === 'answered').length : 0
  const messageCount = Array.isArray(calls) ? calls.filter(c => c.status === 'message').length : 0
  const missedCount = Array.isArray(calls) ? calls.filter(c => c.status === 'missed').length : 0
  const totalCount = Array.isArray(calls) ? calls.length : 0

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl font-semibold tracking-wide text-foreground">Dashboard</h2>
        <p className="text-sm text-muted-foreground mt-1">Overview of your receptionist activity</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={FiPhone} label="Total Calls Today" value={sampleDataOn ? String(totalCount) : '0'} accent />
        <StatCard icon={FiMessageSquare} label="Messages Taken" value={sampleDataOn ? String(messageCount) : '0'} />
        <StatCard icon={FiClock} label="Avg Call Duration" value={sampleDataOn ? '3:11' : '0:00'} />
        <StatCard icon={FiPhoneMissed} label="Missed Calls" value={sampleDataOn ? String(missedCount) : '0'} />
      </div>

      <Card className="shadow-sm border-border/20 overflow-hidden">
        <CardHeader className="bg-gradient-to-r from-primary/5 to-transparent pb-4">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="font-serif text-lg tracking-wide flex items-center gap-2">
                <FiVolume2 className="w-5 h-5 text-primary" />
                Live Voice Call
              </CardTitle>
              <CardDescription className="text-xs tracking-wide mt-1">
                Connect with callers through AI-powered voice reception
              </CardDescription>
            </div>
            <Badge variant={callStatus === 'connected' ? 'default' : 'secondary'} className={callStatus === 'connected' ? 'bg-green-600 text-white hover:bg-green-600' : ''}>
              {callStatus === 'idle' && 'Idle'}
              {callStatus === 'connecting' && 'Connecting...'}
              {callStatus === 'connected' && 'Connected'}
              {callStatus === 'disconnecting' && 'Disconnecting...'}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="p-6">
          <div className="flex flex-col items-center space-y-6">
            <div className="flex items-center gap-6">
              <button
                onClick={callStatus === 'idle' || callStatus === 'disconnecting' ? startCall : endCall}
                disabled={callStatus === 'connecting' || callStatus === 'disconnecting'}
                className={`w-20 h-20 rounded-full flex items-center justify-center transition-all duration-300 shadow-lg ${callStatus === 'connected' ? 'bg-red-500 hover:bg-red-600 shadow-red-500/25' : callStatus === 'connecting' ? 'bg-yellow-500 animate-pulse cursor-not-allowed' : 'bg-green-500 hover:bg-green-600 shadow-green-500/25'}`}
              >
                {callStatus === 'connected' || callStatus === 'disconnecting' ? (
                  <FiPhoneOff className="w-8 h-8 text-white" />
                ) : (
                  <FiPhone className="w-8 h-8 text-white" />
                )}
              </button>

              <button
                onClick={toggleMute}
                disabled={callStatus !== 'connected'}
                className={`w-14 h-14 rounded-full flex items-center justify-center transition-all duration-200 ${callStatus !== 'connected' ? 'bg-muted text-muted-foreground cursor-not-allowed opacity-50' : isMuted ? 'bg-red-100 text-red-600 border-2 border-red-300' : 'bg-secondary text-foreground hover:bg-secondary/80'}`}
              >
                {isMuted ? <FiMicOff className="w-5 h-5" /> : <FiMic className="w-5 h-5" />}
              </button>
            </div>

            <p className="text-sm text-muted-foreground">
              {callStatus === 'idle' && 'Press the green button to start a voice call'}
              {callStatus === 'connecting' && 'Establishing connection...'}
              {callStatus === 'connected' && (isMuted ? 'Microphone is muted' : 'Call is active -- speak to the receptionist')}
              {callStatus === 'disconnecting' && 'Ending call...'}
            </p>

            {callStatus === 'connected' && (
              <div className="flex items-center gap-1 h-8">
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => (
                  <div
                    key={i}
                    className="w-1.5 bg-primary/60 rounded-full animate-pulse"
                    style={{
                      height: `${12 + Math.sin(i * 0.8) * 12}px`,
                      animationDelay: `${i * 0.1}s`,
                      animationDuration: `${0.6 + (i % 3) * 0.2}s`,
                    }}
                  />
                ))}
              </div>
            )}

            <div className="w-full">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-medium text-muted-foreground tracking-wider uppercase">Live Transcript</h4>
                {isAgentThinking && (
                  <span className="text-xs text-primary flex items-center gap-1">
                    <FiActivity className="w-3 h-3 animate-pulse" />
                    Thinking...
                  </span>
                )}
              </div>
              <ScrollArea className="h-40 w-full rounded-lg border border-border/20 bg-background p-3">
                {Array.isArray(transcript) && transcript.length > 0 ? (
                  <div className="space-y-2">
                    {transcript.map((entry, i) => (
                      <div key={i} className={`flex gap-2 ${entry.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${entry.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground'}`}>
                          <p className="text-xs font-medium mb-0.5 opacity-70">{entry.role === 'user' ? 'You' : 'Receptionist'}</p>
                          <p>{entry.text}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
                    {callStatus === 'connected' ? 'Waiting for conversation...' : 'Start a call to see the transcript here'}
                  </div>
                )}
              </ScrollArea>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-sm border-border/20">
        <CardHeader className="pb-3">
          <CardTitle className="font-serif text-lg tracking-wide">Recent Calls</CardTitle>
          <CardDescription className="text-xs">Last calls handled by your receptionist</CardDescription>
        </CardHeader>
        <CardContent>
          {sampleDataOn && Array.isArray(calls) && calls.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/20">
                    <th className="text-left py-2.5 px-3 text-xs font-medium text-muted-foreground tracking-wider uppercase">Caller</th>
                    <th className="text-left py-2.5 px-3 text-xs font-medium text-muted-foreground tracking-wider uppercase">Time</th>
                    <th className="text-left py-2.5 px-3 text-xs font-medium text-muted-foreground tracking-wider uppercase">Duration</th>
                    <th className="text-left py-2.5 px-3 text-xs font-medium text-muted-foreground tracking-wider uppercase">Status</th>
                    <th className="text-right py-2.5 px-3 text-xs font-medium text-muted-foreground tracking-wider uppercase">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {calls.slice(0, 10).map((call) => (
                    <tr key={call.id} className="border-b border-border/10 hover:bg-secondary/30 transition-colors">
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2">
                          <FiUser className="w-3.5 h-3.5 text-muted-foreground" />
                          <span className="font-medium">{call.callerName}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-muted-foreground">{call.time}</td>
                      <td className="py-2.5 px-3 text-muted-foreground">{call.duration}</td>
                      <td className="py-2.5 px-3"><StatusBadge status={call.status} /></td>
                      <td className="py-2.5 px-3 text-right">
                        <Button variant="ghost" size="sm" onClick={() => setSelectedCall(call)} className="text-primary hover:text-primary/80">
                          <FiEye className="w-3.5 h-3.5 mr-1" /> View
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-10">
              <FiPhoneIncoming className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">No calls yet -- your receptionist is ready!</p>
              <p className="text-xs text-muted-foreground mt-1">Toggle Sample Data to see a demo</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// ====== Call History Section ======
function CallHistorySection({
  calls,
  sampleDataOn,
  setSelectedCall,
}: {
  calls: CallRecord[]
  sampleDataOn: boolean
  setSelectedCall: (c: CallRecord) => void
}) {
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [dateFilter, setDateFilter] = useState('all')

  const filteredCalls = Array.isArray(calls) ? calls.filter((call) => {
    const matchesSearch = searchQuery === '' ||
      (call?.callerName ?? '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (call?.phone ?? '').includes(searchQuery) ||
      (call?.summary ?? '').toLowerCase().includes(searchQuery.toLowerCase())
    const matchesStatus = statusFilter === 'all' || call?.status === statusFilter
    return matchesSearch && matchesStatus
  }) : []

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl font-semibold tracking-wide text-foreground">Call History</h2>
        <p className="text-sm text-muted-foreground mt-1">Browse and search past calls</p>
      </div>

      <Card className="shadow-sm border-border/20">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, phone, or summary..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 bg-background"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-40 bg-background">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="answered">Answered</SelectItem>
                <SelectItem value="missed">Missed</SelectItem>
                <SelectItem value="message">Message Taken</SelectItem>
              </SelectContent>
            </Select>
            <Select value={dateFilter} onValueChange={setDateFilter}>
              <SelectTrigger className="w-full sm:w-40 bg-background">
                <SelectValue placeholder="Date Range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Time</SelectItem>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="week">This Week</SelectItem>
                <SelectItem value="month">This Month</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-sm border-border/20">
        <CardContent className="p-0">
          {sampleDataOn && filteredCalls.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/20 bg-secondary/30">
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground tracking-wider uppercase">Caller Name</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground tracking-wider uppercase">Phone</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground tracking-wider uppercase">Date/Time</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground tracking-wider uppercase">Duration</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground tracking-wider uppercase">Status</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground tracking-wider uppercase">Summary</th>
                    <th className="text-right py-3 px-4 text-xs font-medium text-muted-foreground tracking-wider uppercase">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCalls.map((call) => (
                    <tr key={call.id} className="border-b border-border/10 hover:bg-secondary/20 transition-colors cursor-pointer" onClick={() => setSelectedCall(call)}>
                      <td className="py-3 px-4 font-medium">{call.callerName}</td>
                      <td className="py-3 px-4 text-muted-foreground">{call.phone}</td>
                      <td className="py-3 px-4 text-muted-foreground">{call.date} {call.time}</td>
                      <td className="py-3 px-4 text-muted-foreground">{call.duration}</td>
                      <td className="py-3 px-4"><StatusBadge status={call.status} /></td>
                      <td className="py-3 px-4 text-muted-foreground max-w-xs truncate">{call.summary}</td>
                      <td className="py-3 px-4 text-right">
                        <Button variant="ghost" size="sm" className="text-primary">
                          <FiChevronRight className="w-4 h-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-16">
              <FiPhoneIncoming className="w-12 h-12 text-muted-foreground/20 mx-auto mb-4" />
              <p className="text-base font-serif font-medium text-foreground/60">No calls yet</p>
              <p className="text-sm text-muted-foreground mt-1">Your receptionist is ready!</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// ====== Settings Section ======
function SettingsSection({
  businessInfo,
  setBusinessInfo,
  greetingScript,
  setGreetingScript,
  faqs,
  setFaqs,
  teamDirectory,
  setTeamDirectory,
}: {
  businessInfo: { name: string; address: string; hours: string; phone: string }
  setBusinessInfo: (v: { name: string; address: string; hours: string; phone: string }) => void
  greetingScript: string
  setGreetingScript: (v: string) => void
  faqs: FAQ[]
  setFaqs: (v: FAQ[]) => void
  teamDirectory: TeamMember[]
  setTeamDirectory: (v: TeamMember[]) => void
}) {
  const [savedMsg, setSavedMsg] = useState('')
  const [newFaq, setNewFaq] = useState({ question: '', answer: '' })
  const [newMember, setNewMember] = useState({ name: '', department: '', extension: '' })

  const showSaved = (section: string) => {
    setSavedMsg(section)
    setTimeout(() => setSavedMsg(''), 2000)
  }

  const addFaq = () => {
    if (!newFaq.question.trim() || !newFaq.answer.trim()) return
    setFaqs([...faqs, { id: String(Date.now()), question: newFaq.question, answer: newFaq.answer }])
    setNewFaq({ question: '', answer: '' })
    showSaved('faq')
  }

  const deleteFaq = (id: string) => {
    setFaqs(Array.isArray(faqs) ? faqs.filter(f => f.id !== id) : [])
  }

  const addMember = () => {
    if (!newMember.name.trim() || !newMember.department.trim()) return
    setTeamDirectory([...(Array.isArray(teamDirectory) ? teamDirectory : []), { id: String(Date.now()), ...newMember }])
    setNewMember({ name: '', department: '', extension: '' })
    showSaved('team')
  }

  const deleteMember = (id: string) => {
    setTeamDirectory(Array.isArray(teamDirectory) ? teamDirectory.filter(m => m.id !== id) : [])
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl font-semibold tracking-wide text-foreground">Settings</h2>
        <p className="text-sm text-muted-foreground mt-1">Configure your AI receptionist</p>
      </div>

      <Accordion type="single" collapsible defaultValue="business" className="space-y-3">
        <AccordionItem value="business" className="border border-border/20 rounded-lg shadow-sm bg-card px-1">
          <AccordionTrigger className="px-4 py-3 hover:no-underline">
            <div className="flex items-center gap-3">
              <FiGlobe className="w-4 h-4 text-primary" />
              <span className="font-serif font-medium tracking-wide">Business Information</span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="px-4 pb-4">
            <div className="space-y-4">
              <div>
                <Label className="text-xs tracking-wider uppercase text-muted-foreground">Business Name</Label>
                <Input value={businessInfo.name} onChange={(e) => setBusinessInfo({ ...businessInfo, name: e.target.value })} className="mt-1 bg-background" />
              </div>
              <div>
                <Label className="text-xs tracking-wider uppercase text-muted-foreground">Address</Label>
                <Input value={businessInfo.address} onChange={(e) => setBusinessInfo({ ...businessInfo, address: e.target.value })} className="mt-1 bg-background" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs tracking-wider uppercase text-muted-foreground">Business Hours</Label>
                  <Input value={businessInfo.hours} onChange={(e) => setBusinessInfo({ ...businessInfo, hours: e.target.value })} className="mt-1 bg-background" />
                </div>
                <div>
                  <Label className="text-xs tracking-wider uppercase text-muted-foreground">Phone Number</Label>
                  <Input value={businessInfo.phone} onChange={(e) => setBusinessInfo({ ...businessInfo, phone: e.target.value })} className="mt-1 bg-background" />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button onClick={() => showSaved('business')} className="bg-primary text-primary-foreground hover:bg-primary/90">
                  <FiSave className="w-4 h-4 mr-2" /> Save Business Info
                </Button>
                {savedMsg === 'business' && <span className="text-xs text-green-600 flex items-center gap-1"><FiCheck className="w-3 h-3" /> Saved</span>}
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="greeting" className="border border-border/20 rounded-lg shadow-sm bg-card px-1">
          <AccordionTrigger className="px-4 py-3 hover:no-underline">
            <div className="flex items-center gap-3">
              <FiMessageSquare className="w-4 h-4 text-primary" />
              <span className="font-serif font-medium tracking-wide">Greeting Script</span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="px-4 pb-4">
            <div className="space-y-4">
              <div>
                <Label className="text-xs tracking-wider uppercase text-muted-foreground">Custom Greeting</Label>
                <Textarea value={greetingScript} onChange={(e) => setGreetingScript(e.target.value)} rows={4} className="mt-1 bg-background" placeholder="Hi, thanks for calling! How can I help you today?" />
              </div>
              <div className="rounded-lg bg-secondary/50 p-3">
                <p className="text-xs font-medium text-muted-foreground tracking-wider uppercase mb-2">Preview</p>
                <p className="text-sm text-foreground italic">&ldquo;{greetingScript}&rdquo;</p>
              </div>
              <div className="flex items-center gap-2">
                <Button onClick={() => showSaved('greeting')} className="bg-primary text-primary-foreground hover:bg-primary/90">
                  <FiSave className="w-4 h-4 mr-2" /> Save Greeting
                </Button>
                {savedMsg === 'greeting' && <span className="text-xs text-green-600 flex items-center gap-1"><FiCheck className="w-3 h-3" /> Saved</span>}
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="faq" className="border border-border/20 rounded-lg shadow-sm bg-card px-1">
          <AccordionTrigger className="px-4 py-3 hover:no-underline">
            <div className="flex items-center gap-3">
              <FiInfo className="w-4 h-4 text-primary" />
              <span className="font-serif font-medium tracking-wide">FAQ Management</span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="px-4 pb-4">
            <div className="space-y-4">
              {Array.isArray(faqs) && faqs.map((faq) => (
                <div key={faq.id} className="rounded-lg border border-border/20 p-3 bg-background">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-foreground">{faq.question}</p>
                      <p className="text-sm text-muted-foreground mt-1">{faq.answer}</p>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => deleteFaq(faq.id)} className="text-red-500 hover:text-red-600 hover:bg-red-50 shrink-0">
                      <FiTrash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
              <Separator />
              <div className="space-y-3">
                <p className="text-xs font-medium text-muted-foreground tracking-wider uppercase">Add New FAQ</p>
                <Input placeholder="Question" value={newFaq.question} onChange={(e) => setNewFaq(prev => ({ ...prev, question: e.target.value }))} className="bg-background" />
                <Textarea placeholder="Answer" value={newFaq.answer} onChange={(e) => setNewFaq(prev => ({ ...prev, answer: e.target.value }))} rows={2} className="bg-background" />
                <Button onClick={addFaq} variant="outline" disabled={!newFaq.question.trim() || !newFaq.answer.trim()}>
                  <FiPlus className="w-4 h-4 mr-2" /> Add FAQ
                </Button>
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="team" className="border border-border/20 rounded-lg shadow-sm bg-card px-1">
          <AccordionTrigger className="px-4 py-3 hover:no-underline">
            <div className="flex items-center gap-3">
              <FiUser className="w-4 h-4 text-primary" />
              <span className="font-serif font-medium tracking-wide">Team Directory</span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="px-4 pb-4">
            <div className="space-y-4">
              {Array.isArray(teamDirectory) && teamDirectory.map((member) => (
                <div key={member.id} className="rounded-lg border border-border/20 p-3 bg-background flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                      <FiUser className="w-3.5 h-3.5 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">{member.name}</p>
                      <p className="text-xs text-muted-foreground">{member.department} {member.extension ? `-- Ext. ${member.extension}` : ''}</p>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => deleteMember(member.id)} className="text-red-500 hover:text-red-600 hover:bg-red-50">
                    <FiTrash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              ))}
              <Separator />
              <div className="space-y-3">
                <p className="text-xs font-medium text-muted-foreground tracking-wider uppercase">Add Team Member</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Input placeholder="Name" value={newMember.name} onChange={(e) => setNewMember(prev => ({ ...prev, name: e.target.value }))} className="bg-background" />
                  <Input placeholder="Department" value={newMember.department} onChange={(e) => setNewMember(prev => ({ ...prev, department: e.target.value }))} className="bg-background" />
                  <Input placeholder="Extension" value={newMember.extension} onChange={(e) => setNewMember(prev => ({ ...prev, extension: e.target.value }))} className="bg-background" />
                </div>
                <Button onClick={addMember} variant="outline" disabled={!newMember.name.trim() || !newMember.department.trim()}>
                  <FiPlus className="w-4 h-4 mr-2" /> Add Member
                </Button>
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="knowledgebase" className="border border-border/20 rounded-lg shadow-sm bg-card px-1">
          <AccordionTrigger className="px-4 py-3 hover:no-underline">
            <div className="flex items-center gap-3">
              <FiDatabase className="w-4 h-4 text-primary" />
              <span className="font-serif font-medium tracking-wide">Knowledge Base</span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="px-4 pb-4">
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">Upload documents to train your receptionist with business-specific information.</p>
              <KnowledgeBaseUpload ragId={RAG_ID} />
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  )
}

// ====== Call Detail Dialog Content ======
function CallDetailContent({ call }: { call: CallRecord | null }) {
  if (!call) return null
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-xs text-muted-foreground tracking-wider uppercase mb-1">Caller</p>
          <p className="text-sm font-medium">{call.callerName}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground tracking-wider uppercase mb-1">Phone</p>
          <p className="text-sm font-medium">{call.phone}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground tracking-wider uppercase mb-1">Date / Time</p>
          <p className="text-sm font-medium">{call.date} at {call.time}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground tracking-wider uppercase mb-1">Duration</p>
          <p className="text-sm font-medium">{call.duration}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground tracking-wider uppercase mb-1">Status</p>
          <StatusBadge status={call.status} />
        </div>
        {call.callbackNumber ? (
          <div>
            <p className="text-xs text-muted-foreground tracking-wider uppercase mb-1">Callback Number</p>
            <p className="text-sm font-medium">{call.callbackNumber}</p>
          </div>
        ) : null}
      </div>

      {call.reason ? (
        <div>
          <p className="text-xs text-muted-foreground tracking-wider uppercase mb-1">Reason</p>
          <p className="text-sm">{call.reason}</p>
        </div>
      ) : null}

      <Separator />

      <div>
        <p className="text-xs text-muted-foreground tracking-wider uppercase mb-1">Summary</p>
        <p className="text-sm text-foreground">{call.summary}</p>
      </div>

      {call.transcript ? (
        <div>
          <p className="text-xs text-muted-foreground tracking-wider uppercase mb-2">Full Transcript</p>
          <ScrollArea className="h-48 rounded-lg border border-border/20 bg-background p-3">
            <div className="space-y-1">
              {call.transcript.split('\n').map((line, i) => (
                <p key={i} className={`text-sm ${line.startsWith('Agent:') ? 'text-primary font-medium' : 'text-foreground'}`}>
                  {line}
                </p>
              ))}
            </div>
          </ScrollArea>
        </div>
      ) : null}

      {call.messageTaken ? (
        <div className="rounded-lg bg-yellow-50 border border-yellow-200 p-3">
          <div className="flex items-center gap-2 mb-1">
            <FiMessageSquare className="w-4 h-4 text-yellow-600" />
            <p className="text-xs font-medium text-yellow-800 tracking-wider uppercase">Message Taken</p>
          </div>
          <p className="text-sm text-yellow-700">
            {call.reason || call.summary}
            {call.callbackNumber ? ` -- Please call back at ${call.callbackNumber}` : ''}
          </p>
        </div>
      ) : null}
    </div>
  )
}

// ====== Main Page Component ======
export default function Page() {
  const [activeSection, setActiveSection] = useState('dashboard')
  const [receptionistActive, setReceptionistActive] = useState(true)
  const [sampleDataOn, setSampleDataOn] = useState(false)

  // Voice call state
  const [callStatus, setCallStatus] = useState<'idle' | 'connecting' | 'connected' | 'disconnecting'>('idle')
  const [isMuted, setIsMuted] = useState(false)
  const isMutedRef = useRef(false)
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([])
  const [isAgentThinking, setIsAgentThinking] = useState(false)

  // Voice refs
  const wsRef = useRef<WebSocket | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const processorRef = useRef<ScriptProcessorNode | null>(null)
  const nextPlayTimeRef = useRef<number>(0)
  const sampleRateRef = useRef<number>(24000)

  // Call data
  const [calls, setCalls] = useState<CallRecord[]>([])
  const [selectedCall, setSelectedCall] = useState<CallRecord | null>(null)

  // Settings state
  const [businessInfo, setBusinessInfo] = useState({
    name: 'Acme Business Solutions',
    address: '123 Main Street, Suite 100, New York, NY 10001',
    hours: 'Mon-Fri: 9:00 AM - 5:00 PM',
    phone: '(555) 100-2000',
  })
  const [greetingScript, setGreetingScript] = useState(
    'Hi, thanks for calling Acme Business Solutions! How can I help you today?'
  )
  const [faqs, setFaqs] = useState<FAQ[]>([
    { id: '1', question: 'What are your business hours?', answer: 'We are open Monday through Friday, 9 AM to 5 PM.' },
    { id: '2', question: 'Where are you located?', answer: 'We are at 123 Main Street, Suite 100, New York, NY 10001.' },
    { id: '3', question: 'Do you offer free consultations?', answer: 'Yes, we offer a complimentary 30-minute consultation for new clients.' },
  ])
  const [teamDirectory, setTeamDirectory] = useState<TeamMember[]>([
    { id: '1', name: 'Dr. Sarah Williams', department: 'General Practice', extension: '101' },
    { id: '2', name: 'Mark Thompson', department: 'Accounting', extension: '102' },
    { id: '3', name: 'Jennifer Lee', department: 'Customer Support', extension: '103' },
  ])

  // Sample data toggle
  useEffect(() => {
    if (sampleDataOn) {
      setCalls(MOCK_CALLS)
    } else {
      setCalls([])
    }
  }, [sampleDataOn])

  // Keep mute ref in sync
  useEffect(() => {
    isMutedRef.current = isMuted
  }, [isMuted])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.close()
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop())
      }
      if (processorRef.current) {
        processorRef.current.disconnect()
      }
      if (audioContextRef.current) {
        audioContextRef.current.close()
      }
    }
  }, [])

  // Voice call functions
  const startCall = useCallback(async () => {
    setCallStatus('connecting')
    setTranscript([])
    setIsAgentThinking(false)

    try {
      const res = await fetch('https://voice-sip.studio.lyzr.ai/session/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentId: AGENT_ID }),
      })
      const data = await res.json()
      sampleRateRef.current = data?.audioConfig?.sampleRate || 24000

      audioContextRef.current = new AudioContext({ sampleRate: sampleRateRef.current })
      nextPlayTimeRef.current = 0

      streamRef.current = await navigator.mediaDevices.getUserMedia({
        audio: {
          sampleRate: sampleRateRef.current,
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
        },
      })

      const source = audioContextRef.current.createMediaStreamSource(streamRef.current)
      processorRef.current = audioContextRef.current.createScriptProcessor(4096, 1, 1)

      // CRITICAL: silent GainNode to avoid mic echo feedback loop
      const silentGain = audioContextRef.current.createGain()
      silentGain.gain.value = 0
      silentGain.connect(audioContextRef.current.destination)

      source.connect(processorRef.current)
      processorRef.current.connect(silentGain)

      const ws = new WebSocket(data.wsUrl)
      wsRef.current = ws

      ws.onopen = () => {
        setCallStatus('connected')
        if (processorRef.current) {
          processorRef.current.onaudioprocess = (e) => {
            if (ws.readyState !== WebSocket.OPEN) return
            if (isMutedRef.current) return
            const inputData = e.inputBuffer.getChannelData(0)
            const pcm16 = new Int16Array(inputData.length)
            for (let i = 0; i < inputData.length; i++) {
              pcm16[i] = Math.max(-32768, Math.min(32767, Math.floor(inputData[i] * 32768)))
            }
            const base64 = btoa(String.fromCharCode(...new Uint8Array(pcm16.buffer)))
            ws.send(JSON.stringify({ type: 'audio', audio: base64, sampleRate: sampleRateRef.current }))
          }
        }
      }

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data)

          if (msg.type === 'audio' && msg.audio && audioContextRef.current) {
            const binaryStr = atob(msg.audio)
            const bytes = new Uint8Array(binaryStr.length)
            for (let i = 0; i < binaryStr.length; i++) bytes[i] = binaryStr.charCodeAt(i)
            const pcm16 = new Int16Array(bytes.buffer)
            const float32 = new Float32Array(pcm16.length)
            for (let i = 0; i < pcm16.length; i++) float32[i] = pcm16[i] / 32768

            const buffer = audioContextRef.current.createBuffer(1, float32.length, sampleRateRef.current)
            buffer.getChannelData(0).set(float32)
            const sourceNode = audioContextRef.current.createBufferSource()
            sourceNode.buffer = buffer
            sourceNode.connect(audioContextRef.current.destination)

            const currentTime = audioContextRef.current.currentTime
            const startTime = Math.max(currentTime, nextPlayTimeRef.current)
            sourceNode.start(startTime)
            nextPlayTimeRef.current = startTime + buffer.duration
          }

          if (msg.type === 'transcript') {
            setTranscript(prev => [
              ...prev,
              {
                role: msg.role === 'user' ? 'user' as const : 'agent' as const,
                text: msg.text,
                timestamp: new Date(),
              },
            ])
            setIsAgentThinking(false)
          }

          if (msg.type === 'thinking') {
            setIsAgentThinking(true)
          }

          if (msg.type === 'clear') {
            setIsAgentThinking(false)
          }

          if (msg.type === 'error') {
            console.error('Voice error:', msg)
          }
        } catch {
          // Non-JSON message, ignore
        }
      }

      ws.onerror = () => {
        setCallStatus('idle')
      }

      ws.onclose = () => {
        setCallStatus('idle')
        setIsAgentThinking(false)
      }
    } catch (err) {
      console.error('Call start error:', err)
      setCallStatus('idle')
    }
  }, [])

  const endCall = useCallback(() => {
    setCallStatus('disconnecting')
    if (wsRef.current) {
      wsRef.current.close()
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop())
    }
    if (processorRef.current) {
      processorRef.current.disconnect()
    }
    if (audioContextRef.current) {
      audioContextRef.current.close()
    }
    wsRef.current = null
    streamRef.current = null
    processorRef.current = null
    audioContextRef.current = null
    nextPlayTimeRef.current = 0
    setCallStatus('idle')
    setIsAgentThinking(false)
  }, [])

  const toggleMute = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getAudioTracks().forEach(track => {
        track.enabled = !track.enabled
      })
      setIsMuted(prev => !prev)
    }
  }, [])

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex">
        {/* Sidebar */}
        <Sidebar
          activeSection={activeSection}
          setActiveSection={setActiveSection}
          receptionistActive={receptionistActive}
          setReceptionistActive={setReceptionistActive}
        />

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-h-screen overflow-hidden">
          {/* Top Bar */}
          <div className="border-b border-border/20 bg-card/50 px-6 py-3 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <h2 className="font-serif text-sm font-medium text-foreground tracking-wide capitalize">{activeSection === 'history' ? 'Call History' : activeSection}</h2>
            </div>
            <div className="flex items-center gap-3">
              <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground tracking-wide cursor-pointer">Sample Data</Label>
              <Switch id="sample-toggle" checked={sampleDataOn} onCheckedChange={setSampleDataOn} />
            </div>
          </div>

          {/* Page Content */}
          <div className="flex-1 overflow-y-auto">
            <div className="p-6 max-w-6xl mx-auto">
              {activeSection === 'dashboard' && (
                <DashboardSection
                  calls={calls}
                  callStatus={callStatus}
                  isMuted={isMuted}
                  transcript={transcript}
                  isAgentThinking={isAgentThinking}
                  startCall={startCall}
                  endCall={endCall}
                  toggleMute={toggleMute}
                  setSelectedCall={setSelectedCall}
                  sampleDataOn={sampleDataOn}
                />
              )}

              {activeSection === 'history' && (
                <CallHistorySection
                  calls={calls}
                  sampleDataOn={sampleDataOn}
                  setSelectedCall={setSelectedCall}
                />
              )}

              {activeSection === 'settings' && (
                <SettingsSection
                  businessInfo={businessInfo}
                  setBusinessInfo={setBusinessInfo}
                  greetingScript={greetingScript}
                  setGreetingScript={setGreetingScript}
                  faqs={faqs}
                  setFaqs={setFaqs}
                  teamDirectory={teamDirectory}
                  setTeamDirectory={setTeamDirectory}
                />
              )}

              {/* Agent Info Section */}
              <div className="mt-8 mb-6">
                <Card className="shadow-sm border-border/20">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                          <FiActivity className="w-4 h-4 text-primary" />
                        </div>
                        <div>
                          <p className="text-xs font-medium text-foreground tracking-wide">Voice Receptionist Agent</p>
                          <p className="text-xs text-muted-foreground">Voice AI -- Answers calls, takes messages, routes inquiries</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${callStatus === 'connected' ? 'bg-green-500 animate-pulse' : callStatus === 'connecting' ? 'bg-yellow-500 animate-pulse' : 'bg-muted-foreground/40'}`} />
                        <span className="text-xs text-muted-foreground">
                          {callStatus === 'connected' ? 'Active' : callStatus === 'connecting' ? 'Connecting' : 'Standby'}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </div>

        {/* Call Detail Dialog */}
        <Dialog open={selectedCall !== null} onOpenChange={(open) => { if (!open) setSelectedCall(null) }}>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-serif tracking-wide flex items-center gap-2">
                <FiPhone className="w-4 h-4 text-primary" />
                Call Details
              </DialogTitle>
              <DialogDescription className="text-xs tracking-wide">
                {selectedCall?.callerName ?? 'Unknown'} -- {selectedCall?.date ?? ''} at {selectedCall?.time ?? ''}
              </DialogDescription>
            </DialogHeader>
            <CallDetailContent call={selectedCall} />
          </DialogContent>
        </Dialog>
      </div>
    </ErrorBoundary>
  )
}
