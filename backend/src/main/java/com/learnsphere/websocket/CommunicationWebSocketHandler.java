package com.learnsphere.websocket;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.learnsphere.model.User;
import com.learnsphere.security.CurrentUserResolver;
import com.learnsphere.service.CommunicationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.io.IOException;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;

@Component
public class CommunicationWebSocketHandler extends TextWebSocketHandler {
    private static final Logger logger = LoggerFactory.getLogger(CommunicationWebSocketHandler.class);
    private static final String USER_ID = "authenticatedUserId";

    private final ObjectMapper objectMapper;
    private final CurrentUserResolver userResolver;
    private final CommunicationService communications;
    private final ChatSessionRegistry sessions;

    public CommunicationWebSocketHandler(
            ObjectMapper objectMapper,
            CurrentUserResolver userResolver,
            CommunicationService communications,
            ChatSessionRegistry sessions) {
        this.objectMapper = objectMapper;
        this.userResolver = userResolver;
        this.communications = communications;
        this.sessions = sessions;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) {
        CompletableFuture.delayedExecutor(5, TimeUnit.SECONDS).execute(() -> {
            if (session.isOpen() && !session.getAttributes().containsKey(USER_ID)) {
                closePolicy(session, "Authentication is required.");
            }
        });
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) throws IOException {
        if (message.getPayloadLength() > 8192) {
            closePolicy(session, "WebSocket frames may not exceed 8 KB.");
            return;
        }
        JsonNode frame;
        try {
            frame = objectMapper.readTree(message.getPayload());
        } catch (IOException ex) {
            sendError(session, "Invalid WebSocket message.");
            return;
        }
        String type = frame.path("type").asText("");

        if (!session.getAttributes().containsKey(USER_ID)) {
            authenticate(session, frame, type);
            return;
        }

        String conversationId = frame.path("conversationId").asText("");
        if ("SUBSCRIBE".equals(type)) {
            String userId = (String) session.getAttributes().get(USER_ID);
            if (conversationId.isBlank() || !communications.isParticipant(conversationId, userId)) {
                sendError(session, "You are not a participant in this conversation.");
                return;
            }
            sessions.subscribe(conversationId, session);
            send(session, Map.of("type", "SUBSCRIBED", "conversationId", conversationId));
        } else if ("UNSUBSCRIBE".equals(type)) {
            sessions.unsubscribe(conversationId, session);
            send(session, Map.of("type", "UNSUBSCRIBED", "conversationId", conversationId));
        } else if ("PING".equals(type)) {
            send(session, Map.of("type", "PONG"));
        } else {
            sendError(session, "Only SUBSCRIBE, UNSUBSCRIBE, and PING frames are accepted.");
        }
    }

    private void authenticate(WebSocketSession session, JsonNode frame, String type) throws IOException {
        if (!"AUTH".equals(type)) {
            closePolicy(session, "Authenticate before subscribing to chat.");
            return;
        }
        try {
            User actor = userResolver.requireUser("Bearer " + frame.path("token").asText(""));
            session.getAttributes().put(USER_ID, actor.getId());
            session.getAttributes().put("authenticatedUser", actor);
            send(session, Map.of("type", "AUTHENTICATED", "userId", actor.getId()));
        } catch (ResponseStatusException ex) {
            closePolicy(session, "The session is invalid or expired.");
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        sessions.remove(session);
    }

    @Override
    public void handleTransportError(WebSocketSession session, Throwable exception) {
        logger.warn("Communication WebSocket transport failed.", exception);
        sessions.remove(session);
    }

    private void sendError(WebSocketSession session, String message) throws IOException {
        send(session, Map.of("type", "ERROR", "message", message));
    }

    private void send(WebSocketSession session, Object payload) throws IOException {
        synchronized (session) {
            session.sendMessage(new TextMessage(objectMapper.writeValueAsString(payload)));
        }
    }

    private void closePolicy(WebSocketSession session, String reason) {
        try {
            if (session.isOpen()) session.close(new CloseStatus(1008, reason));
        } catch (IOException ex) {
            logger.debug("Could not close an invalid communication socket cleanly.", ex);
        }
    }
}
