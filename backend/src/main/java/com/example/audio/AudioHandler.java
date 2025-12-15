
package com.example.audio;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.socket.*;
import org.springframework.web.socket.handler.BinaryWebSocketHandler;

public class AudioHandler extends BinaryWebSocketHandler {
    private static final Logger log = LoggerFactory.getLogger(AudioHandler.class);

    @Override
    protected void handleBinaryMessage(WebSocketSession session, BinaryMessage message) {
        // avoid expensive operations here; just note the received length at debug level
        log.debug("Audio chunk received: {} bytes from session={}", message.getPayloadLength(), session.getId());
    }
}
