(() => {
    const CHAT_PORT = 8001;
    const protocol = location.protocol === "https:" ? "wss" : "ws";


    function addNotice(container, text) {
        const notice = document.createElement("p");
        notice.style.cssText = "color: #888; font-size: 0.9em; text-align: center; margin: 4px 0;";
        notice.textContent = text;
        container.append(notice);
    }

    function addMessage(container, message) {
        if (!container.dataset.started) {
            container.innerHTML = "";
            container.dataset.started = "true";
        }
        const line = document.createElement("div");
        line.style.margin = "6px 0";
        const name = document.createElement("strong");
        name.textContent = message.sender;
        const time = document.createElement("span");
        time.style.cssText = "color: #888; font-size: 0.85em; margin-left: 6px;";
        time.textContent = new Date(message.time).toLocaleTimeString("fi-FI", { hour: "2-digit", minute: "2-digit" });
        const text = document.createElement("div");
        text.textContent = message.text;
        line.append(name, time, text);
        container.append(line);
        container.scrollTop = container.scrollHeight;
    }

    async function setupChat(widget) {
        widget.dataset.ready = "true";
        const container = widget.querySelector("#chat-messages-container");
        const input = widget.querySelector("#chat-input-field");
        const button = widget.querySelector("#chat-send-button");
        const room = encodeURIComponent(widget.dataset.room);
        const ticketUrl = widget.dataset.ticketUrl;

        let ticket;

        try {
            const response = await fetch(ticketUrl, {
                credentials: "same-origin",
                cache: "no-store"
            });

            if (!response.ok) {
                throw new Error("Chat authentication failed");
            }

            const data = await response.json();
            ticket = data.ticket;

            if (!ticket) {
                throw new Error("Missing chat ticket");
            }
        } catch (error) {
            addNotice(container, "Unable to authenticate chat connection.");
            return;
        }

        const socket = new WebSocket(
            `${protocol}://${location.hostname}:${CHAT_PORT}/ws/chat/${room}/?ticket=${encodeURIComponent(ticket)}`
        );

        socket.onmessage = (event) => addMessage(container, JSON.parse(event.data));
        socket.onclose = () => addNotice(container, "Chat is offline. Reload the page to try again.");

        const send = () => {
            const text = input.value.trim();
            if (!text || socket.readyState !== WebSocket.OPEN) return;
            socket.send(JSON.stringify({ text }));
            input.value = "";
        };
        button.addEventListener("click", send);
        input.addEventListener("keydown", (event) => {
            if (event.key === "Enter") send();
        });
    }

    function findWidgets() {
        document.querySelectorAll("#custom-chat-widget[data-room]:not([data-ready])").forEach(setupChat);
    }

    function start() {
        findWidgets();
        new MutationObserver(findWidgets).observe(document.body, { childList: true, subtree: true });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", start);
    } else {
        start();
    }
})();