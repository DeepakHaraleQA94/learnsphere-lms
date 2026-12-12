package com.learnsphere.websocket;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;

import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class ChatSessionRegistry {
    private static final Logger logger = LoggerFactory.getLogger(ChatSessionRegistry.class);

    private final ObjectMapper objectMapper;
    private final ConcurrentHashMap<String, Set<WebSocketSession>> sessionsByConversation = new ConcurrentHashMap<>();

    public ChatSessionRegistry(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public void subscribe(String conversationId, WebSocketSession session) {
        sessionsByConversation.computeIfAbsent(conversationId, ignored -> ConcurrentHashMap.newKeySet()).add(session);
        @SuppressWarnings("unchecked")
        Set<String> subscriptions = (Set<String>) session.getAttributes().computeIfAbsent(
                "conversationSubscriptions", ignored -> ConcurrentHashMap.newKeySet());
        subscriptions.add(conversationId);
    }

    public void unsubscribe(String conversationId, WebSocketSession session) {
        Set<WebSocketSession> subscribers = sessionsByConversation.get(conversationId);
        if (subscribers != null) {
            subscribers.remove(session);
            if (subscribers.isEmpty()) sessionsByConversation.remove(conversationId, subscribers);
        }
        Object value = session.getAttributes().get("conversationSubscriptions");
        if (value instanceof Set<?> subscriptions) subscriptions.remove(conversationId);
    }

    public void remove(WebSocketSession session) {
        Object value = session.getAttributes().get("conversationSubscriptions");
        if (value instanceof Set<?> subscriptions) {
            for (Object conversationId : subscriptions.toArray()) {
                if (conversationId instanceof String id) unsubscribe(id, session);
            }
        }
    }

    public void publish(String conversationId, Object payload) {
        final String json;
        try {
            json = objectMapper.writeValueAsString(payload);
        } catch (JsonProcessingException ex) {
            logger.error("Could not encode a chat event for conversation {}", conversationId, ex);
            return;
        }

        Set<WebSocketSession> subscribers = sessionsByConversation.get(conversationId);
        if (subscribers == null) return;
        TextMessage message = new TextMessage(json);
        for (WebSocketSession session : subscribers) {
            if (!session.isOpen()) {
                unsubscribe(conversationId, session);
                continue;
            }
            try {
                synchronized (session) {
                    session.sendMessage(message);
                }
            } catch (Exception ex) {
                logger.warn("Could not deliver a chat update to an active session.", ex);
                unsubscribe(conversationId, session);
            }
        }
    }
}
