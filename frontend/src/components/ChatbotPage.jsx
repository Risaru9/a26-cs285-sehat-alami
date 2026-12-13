import { useEffect, useRef, useState } from 'react';
import { Bell, CircleUserRound, FileText, Send } from 'lucide-react';
import robotMascot from '../assets/Cheerful Wellness Robot Mascot 1.png';
import '../styles/ChatbotPage.css';

const popularQuestions = [
  'Berapa jumlah booking bulan ini?',
  'Siapa pelanggan yang berpotensi kembali?',
  'Layanan apa yang paling banyak diminati?',
];

const initialMessages = [
  {
    id: 1,
    question: popularQuestions[0],
    answer: 'Pada periode 1 - 30 November 2026, terdapat sebanyak 120 booking dengan 110 kehadiran',
    source: 'Dashboard 30 November 2026',
    details: 'Ringkasan booking dan kehadiran untuk periode 1 - 30 November 2026.',
  },
];

const getAnswer = (question) => {
  const normalizedQuestion = question.toLocaleLowerCase('id-ID');

  if (normalizedQuestion.includes('booking')) {
    return {
      answer: 'Pada periode 1 - 30 November 2026, terdapat sebanyak 120 booking dengan 110 kehadiran',
      source: 'Dashboard 30 November 2026',
      details: 'Ringkasan booking dan kehadiran untuk periode 1 - 30 November 2026.',
    };
  }

  if (normalizedQuestion.includes('pelanggan') || normalizedQuestion.includes('kembali')) {
    return {
      answer: 'Pelanggan yang berpotensi kembali dapat dilihat pada menu Potensi Pelanggan. Tindak lanjuti rekomendasi yang tersedia.',
      source: 'Potensi Pelanggan',
      details: 'Buka menu Potensi Pelanggan untuk melihat daftar dan rekomendasi tindak lanjut.',
    };
  }

  if (normalizedQuestion.includes('layanan') || normalizedQuestion.includes('diminati')) {
    return {
      answer: 'Ringkasan layanan terpopuler tersedia di Dashboard berdasarkan jumlah booking pada periode berjalan.',
      source: 'Dashboard',
      details: 'Buka Dashboard untuk melihat ringkasan performa layanan.',
    };
  }

  return {
    answer: 'Saya belum menemukan ringkasan untuk pertanyaan tersebut. Coba pilih pertanyaan populer di sebelah kiri.',
    source: 'Asisten Chatbot',
    details: 'Pertanyaan populer menggunakan data contoh pada dashboard.',
  };
};

function ChatbotPage() {
  const [messages, setMessages] = useState(() => {
    const question = new URLSearchParams(window.location.search).get('question')?.trim();
    if (!question) {
      return initialMessages;
    }

    return [{
      id: 1,
      question,
      ...getAnswer(question),
    }];
  });
  const [draft, setDraft] = useState('');
  const [expandedMessageId, setExpandedMessageId] = useState(null);
  const conversationRef = useRef(null);
  const nextMessageId = useRef(2);

  useEffect(() => {
    const conversation = conversationRef.current;
    if (conversation) {
      conversation.scrollTop = conversation.scrollHeight;
    }
  }, [messages]);

  const sendQuestion = (question) => {
    const cleanQuestion = question.trim();
    if (!cleanQuestion) {
      return;
    }

    setMessages((currentMessages) => [
      ...currentMessages,
      {
        id: nextMessageId.current++,
        question: cleanQuestion,
        ...getAnswer(cleanQuestion),
      },
    ]);
    setDraft('');
  };

  return (
    <div className="chatbot-screen">
      <header className="page-header">
        <div>
          <h1>Chatbot AI</h1>
          <p>Tanya jawab seputar data praktik</p>
        </div>
        <div className="page-header-actions">
          <button type="button" className="header-icon" aria-label="Notifikasi">
            <Bell size={19} />
          </button>
          <button type="button" className="header-icon" aria-label="Profil">
            <CircleUserRound size={32} />
          </button>
        </div>
      </header>

      <section className="chatbot-page" aria-label="Chatbot AI">
        <aside className="chatbot-popular" aria-label="Pertanyaan populer">
          <h2>Pertanyaan populer</h2>
          <div className="chatbot-popular-list">
            {popularQuestions.map((question) => (
              <button
                type="button"
                key={question}
                onClick={() => sendQuestion(question)}
              >
                {question}
              </button>
            ))}
          </div>
        </aside>

        <div
          className="chatbot-messages"
          ref={conversationRef}
          role="log"
          aria-live="polite"
          aria-label="Percakapan"
        >
          {messages.map((message) => (
            <article className="chatbot-turn" key={message.id}>
              <p className="chatbot-question">{message.question}</p>
              <section className="chatbot-answer">
                <p>{message.answer}</p>
                <div className="chatbot-answer-source">
                  <span>Sumber: {message.source}</span>
                  <button
                    type="button"
                    onClick={() => setExpandedMessageId((current) => (
                      current === message.id ? null : message.id
                    ))}
                    aria-expanded={expandedMessageId === message.id}
                  >
                    <FileText size={14} aria-hidden="true" />
                    {expandedMessageId === message.id ? 'Tutup Detail' : 'Lihat Detail'}
                  </button>
                </div>
                {expandedMessageId === message.id && (
                  <p className="chatbot-answer-details">{message.details}</p>
                )}
              </section>
            </article>
          ))}
        </div>

        <img
          className="chatbot-robot"
          src={robotMascot}
          alt="Robot asisten kesehatan"
        />

        <form
          className="chatbot-composer"
          onSubmit={(event) => {
            event.preventDefault();
            sendQuestion(draft);
          }}
        >
          <input
            type="text"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Tanyakan sesuatu disini......."
            aria-label="Tulis pertanyaan"
          />
          <button
            type="submit"
            aria-label="Kirim pertanyaan"
            disabled={!draft.trim()}
          >
            <Send size={19} />
          </button>
        </form>
      </section>
    </div>
  );
}

export default ChatbotPage;
