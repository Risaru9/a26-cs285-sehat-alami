import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, CircleUserRound, FileText, Send, Sparkles } from 'lucide-react';
import robotMascot from '../assets/Cheerful Wellness Robot Mascot 1.png';
import '../styles/ChatbotPage.css';
import { useAccountPreferences } from '../accountPreferences';
import { apiRequest, getAuth, logout, pendingKey } from '../chatApi';

const popularQuestions = [
  'Berapa jumlah booking hari ini?',
  'Berapa kunjungan selesai bulan ini?',
  'Bagaimana performa bisnis bulan ini dan apa yang perlu diprioritaskan?',
  'Berapa pelanggan berpotensi kembali dalam 30 hari?',
];

function ChatConversation({ auth, onLogout }) {
  const preferences = useAccountPreferences();
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [expandedMessageId, setExpandedMessageId] = useState(null);
  const conversationRef = useRef(null);
  const sessionKey = 'sehat-chat-session-' + auth.user.id;
  const sessionId = useRef(sessionStorage.getItem(sessionKey));
  const sending = useRef(false);
  const token = auth.accessToken;

  const sendQuestion = useCallback(async (question) => {
    const cleanQuestion = question.trim();
    if (!cleanQuestion || cleanQuestion.length > 400 || sending.current) return;

    sending.current = true;
    setBusy(true);
    setError('');
    setDraft('');
    sessionStorage.removeItem(pendingKey);
    setMessages((current) => [...current, {
      id: 'pending',
      sender_type: 'user',
      message_content: cleanQuestion,
    }]);

    try {
      if (!sessionId.current) {
        const session = await apiRequest('/chat/sessions', {
          token,
          method: 'POST',
          body: { session_title: cleanQuestion.slice(0, 150) },
        });
        sessionId.current = String(session.id);
        sessionStorage.setItem(sessionKey, sessionId.current);
      }

      const result = await apiRequest('/chat/sessions/messages', {
        token,
        method: 'POST',
        body: { session_id: sessionId.current, question: cleanQuestion },
      });
      setMessages((current) => [
        ...current.filter((message) => message.id !== 'pending'),
        result.user_message, result.assistant_message,
      ]);
    } catch (error) {
      setMessages((current) => current.filter((message) => message.id !== 'pending'));
      setDraft(cleanQuestion);
      setError(error.message);
      if (error.status === 401) onLogout('Sesi masuk telah berakhir. Silakan masuk kembali.');
      if (error.status === 404) {
        sessionStorage.removeItem(sessionKey);
        sessionId.current = null;
      }
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }, [token, sessionKey, onLogout]);

  useEffect(() => {
    let active = true;
    async function initialize() {
      try {
        const history = sessionId.current
          ? await apiRequest('/chat/sessions/' + sessionId.current + '/messages', { token })
          : await Promise.resolve({ messages: [] });
        if (!active) return;
        setMessages(history.messages);
      } catch (error) {
        if (!active) return;
        if (error.status === 401) {
          onLogout('Sesi masuk telah berakhir. Silakan masuk kembali.');
          return;
        }
        if (error.status === 404) {
          sessionStorage.removeItem(sessionKey);
          sessionId.current = null;
        } else {
          setError(error.message);
          return;
        }
      }
      setReady(true);

      // Consume the dashboard question once, after history and authentication are ready.
      const question = sessionStorage.getItem(pendingKey)
        || new URLSearchParams(window.location.search).get('question');
      if (question) {
        window.history.replaceState(null, '', window.location.pathname);
        await sendQuestion(question.slice(0, 400));
      }
    }
    initialize();
    return () => { active = false; };
  }, [token, sessionKey, onLogout, sendQuestion]);

  useEffect(() => {
    const conversation = conversationRef.current;
    if (conversation) conversation.scrollTop = conversation.scrollHeight;
  }, [messages, busy]);

  return (
    <>
      <div className="chatbot-connection">
        <span>Gemini &amp; Qwen RAG · {preferences.fullName || auth.user.name} · {auth.user.role}</span>
        <button type="button" disabled={busy} onClick={() => onLogout()}>Keluar dari chat</button>
      </div>
      <section className="chatbot-page" aria-label="Chatbot AI">
        <aside className="chatbot-popular" aria-label="Pertanyaan populer">
          <h2>Pertanyaan populer</h2>
          <select className="chatbot-popular-select" aria-label="Pilih pertanyaan populer" value=""
            disabled={!ready || busy} onChange={(event) => { if (event.target.value) sendQuestion(event.target.value); }}>
            <option value="">Pilih pertanyaan populer</option>
            {popularQuestions.map((question) => <option key={question} value={question}>{question}</option>)}
          </select>
          <div className="chatbot-popular-list">
            {popularQuestions.map((question) => (
              <button type="button" key={question} disabled={!ready || busy} onClick={() => sendQuestion(question)}>
                {question}
              </button>
            ))}
          </div>
        </aside>

        <div className="chatbot-messages" ref={conversationRef} role="log" aria-live="polite" aria-label="Percakapan">
          {!messages.length && !error && (
            <div className="chatbot-welcome">
              <span className="chatbot-welcome-icon"><Sparkles size={26} strokeWidth={1.8} /></span>
              <h2>{ready ? 'Mulai percakapan' : 'Memuat riwayat chat…'}</h2>
              <p>{ready ? 'Tanyakan booking, kunjungan, atau potensi pelanggan Sehat Alami.' : 'Mohon tunggu sebentar.'}</p>
            </div>
          )}
          {messages.map((message) => (
            <article className="chatbot-turn" key={message.id}>
              {message.sender_type === 'user' ? (
                <p className="chatbot-question">{message.message_content}</p>
              ) : (
                <section className="chatbot-answer">
                  <div className="chatbot-answer-author"><Sparkles size={15} /> Asisten Sehat Alami</div>
                  <p className="chatbot-answer-text">{message.message_content}</p>
                  <div className="chatbot-answer-source">
                    {message.metadata?.generation_provider&&<span>Model: {message.metadata.generation_provider==='gemini'?'Gemini':'Qwen'} · {message.metadata.generation_model}</span>}
                    {message.metadata?.intent && <span>Intent: {message.metadata.intent}</span>}
                    {message.metadata?.ai_status === 'partial_answer' && <span>Data tersedia sebagian</span>}
                    {message.metadata?.is_simulated && <span>Sumber data simulasi DS</span>}
                    <span>Sumber: {message.citations?.map((source) => source.title).join(', ') || 'Tidak ada rujukan'}</span>
                    {!!message.citations?.length && (
                      <button type="button" aria-expanded={expandedMessageId === message.id}
                        onClick={() => setExpandedMessageId((current) => current === message.id ? null : message.id)}>
                        <FileText size={14} aria-hidden="true" />
                        {expandedMessageId === message.id ? 'Tutup Detail' : 'Lihat Detail'}
                      </button>
                    )}
                  </div>
                  {expandedMessageId === message.id && (
                    <ul className="chatbot-answer-details">
                      {message.citations.map((source) => (
                        <li key={source.id}>{source.title} · {source.id} · {source.version}</li>
                      ))}
                    </ul>
                  )}
                </section>
              )}
            </article>
          ))}
          {busy && <p className="chatbot-empty chatbot-loading" role="status"><span className="chatbot-loading-dot" /> Memproses pertanyaan dan konteks operasional…</p>}
          {error && <p className="chatbot-error" role="alert">{error}{!ready && ' Muat ulang halaman untuk mencoba lagi.'}</p>}
        </div>

        <img className="chatbot-robot" src={robotMascot} alt="Robot asisten kesehatan" />
        <form className="chatbot-composer" onSubmit={(event) => { event.preventDefault(); sendQuestion(draft); }}>
          <input type="text" value={draft} maxLength={400} onChange={(event) => setDraft(event.target.value)}
            placeholder="Tanyakan booking atau kunjungan…" aria-label="Tulis pertanyaan" disabled={!ready || busy} />
          <button type="submit" aria-label="Kirim pertanyaan" disabled={!ready || busy || !draft.trim()}>
            <Send size={19} />
          </button>
        </form>
      </section>
    </>
  );
}

function ChatbotPage() {
  const auth = getAuth();
  const onLogout = useCallback(() => logout(), []);

  return (
    <div className="chatbot-screen">
      <header className="page-header">
        <div>
          <h1>Chatbot AI</h1>
          <p>Booking, kunjungan, dan potensi pelanggan · Gemini &amp; Qwen RAG</p>
        </div>
        <div className="page-header-actions">
          {auth?.user.role==='admin'&&<a className="header-icon" href="/pengingat-booking" aria-label="Notifikasi"><Bell size={19} /></a>}
          <a className="header-icon" href="/pengaturan" aria-label="Profil"><CircleUserRound size={32} /></a>
        </div>
      </header>
      {auth
        ? <ChatConversation auth={auth} onLogout={onLogout} />
        : <a href="/login">Masuk untuk menggunakan chatbot</a>}
    </div>
  );
}

export default ChatbotPage;
