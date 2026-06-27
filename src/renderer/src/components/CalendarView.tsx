import React, { useRef } from 'react'
import FullCalendar from '@fullcalendar/react'
import timeGridPlugin from '@fullcalendar/timegrid'
import dayGridPlugin from '@fullcalendar/daygrid'
import interactionPlugin from '@fullcalendar/interaction'
import type { CalendarEvent } from '../../../../shared/types'

const CATEGORY_COLORS: Record<string, string> = {
  work: '#7c6af7',
  study: '#3b82f6',
  break: '#4ade80',
  personal: '#f59e0b'
}

interface Props {
  events: CalendarEvent[]
  onDeleteEvent: (id: number) => void
}

export default function CalendarView({ events, onDeleteEvent }: Props): React.ReactElement {
  const calRef = useRef<FullCalendar>(null)

  const fcEvents = events.map((e) => ({
    id: String(e.id),
    title: e.title,
    start: e.start,
    end: e.end,
    backgroundColor: CATEGORY_COLORS[e.category] ?? '#7c6af7',
    borderColor: 'transparent',
    extendedProps: { category: e.category }
  }))

  return (
    <div
      style={{
        flex: 1,
        padding: '12px 16px',
        overflow: 'auto',
        background: 'var(--bg)'
      }}
    >
      <FullCalendar
        ref={calRef}
        plugins={[timeGridPlugin, dayGridPlugin, interactionPlugin]}
        initialView="timeGridWeek"
        headerToolbar={{
          left: 'prev,next today',
          center: 'title',
          right: 'dayGridMonth,timeGridWeek,timeGridDay'
        }}
        locale="ko"
        events={fcEvents}
        height="100%"
        nowIndicator
        eventClick={(info) => {
          const id = parseInt(info.event.id)
          if (confirm(`"${info.event.title}" 일정을 삭제할까요?`)) {
            onDeleteEvent(id)
          }
        }}
        slotMinTime="06:00:00"
        slotMaxTime="24:00:00"
        allDaySlot={false}
        eventTimeFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }}
        buttonText={{ today: '오늘', month: '월', week: '주', day: '일' }}
      />
    </div>
  )
}
