const form = document.querySelector("#composer");
const input = document.querySelector("#question");
const send = document.querySelector("#send");
const conversation = document.querySelector("#conversation");
const messages = document.querySelector("#messages");
const examples = document.querySelector("#examples");
const loading = document.querySelector("#loading");

const replyStatus = {
    out_of_scope: "Di luar konteks",
    handoff_required: "Arahan ke petugas",
    insufficient_context: "Referensi belum cukup",
    needs_clarification: "Perlu klarifikasi",
    partial_answer: "Saran belum tersedia",
};

function showMessage(label, text, kind, reply = null) {
    const message = document.createElement("article");
    message.className = "message " + kind;
    const title = document.createElement("h2");
    title.textContent = label;
    const body = document.createElement("p");
    body.textContent = text;
    message.append(title, body);

    if (reply) {
        const details = document.createElement("div");
        details.className = "details";
        const intent = document.createElement("p");
        intent.className = "intent";
        intent.textContent = "Intent " + (reply.intent ?? "belum tersedia");
        details.append(intent);

        const statusLabel = replyStatus[reply.status];
        if (statusLabel) {
            const status = document.createElement("p");
            status.textContent = statusLabel;
            details.append(status);
        }

        const sourceTitle = document.createElement("h3");
        sourceTitle.textContent = "Sumber";
        details.append(sourceTitle);
        if (reply.sources.length) {
            const sources = document.createElement("ul");
            for (const source of reply.sources) {
                const item = document.createElement("li");
                item.textContent = source.title + " · " + source.id + " · " + source.version;
                sources.append(item);
            }
            details.append(sources);
        } else {
            const sources = document.createElement("p");
            sources.textContent = "Tidak ada rujukan.";
            details.append(sources);
        }
        message.append(details);
    }

    messages.append(message);
    conversation.scrollTop = conversation.scrollHeight;
}

examples.addEventListener("click", (event) => {
    const example = event.target.closest("button");
    if (example) {
        input.value = example.textContent;
        input.focus();
    }
});

input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        if (!send.disabled) form.requestSubmit();
    }
});

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const question = input.value.trim();
    if (!question || send.disabled) return;

    examples.hidden = true;
    input.readOnly = true;
    send.disabled = true;
    showMessage("Kamu", question, "user");
    loading.hidden = false;
    conversation.scrollTop = conversation.scrollHeight;

    try {
        const response = await fetch("/chat/answer", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ question }),
        });
        const reply = await response.json();
        if (!response.ok) {
            showMessage("Gagal mengirim", reply.error?.message ?? "Layanan belum tersedia. Coba lagi.", "error");
            return;
        }
        showMessage("Asisten", reply.answer, "assistant", reply);
        input.value = "";
    } catch {
        showMessage("Gagal mengirim", "Periksa apakah layanan AI lokal masih berjalan, lalu coba lagi.", "error");
    } finally {
        loading.hidden = true;
        input.readOnly = false;
        send.disabled = false;
        input.focus({ preventScroll: true });
    }
});
