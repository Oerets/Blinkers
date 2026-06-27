const statusEl = document.getElementById('status')

fetch('http://localhost:27153/health')
  .then((r) => {
    if (r.ok) {
      statusEl.textContent = '● Focus Agent 연결됨'
      statusEl.className = 'ok'
    } else {
      throw new Error()
    }
  })
  .catch(() => {
    statusEl.textContent = '● Focus Agent 미실행'
    statusEl.className = 'err'
  })
