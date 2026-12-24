package al.troka.web;

import al.troka.dto.Dtos.ChatRequest;
import al.troka.dto.Dtos.ChatResponse;
import al.troka.service.ChatService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private final ChatService chat;

    public ChatController(ChatService chat) { this.chat = chat; }

    @PostMapping
    public ChatResponse chat(@Valid @RequestBody ChatRequest req) {
        return chat.reply(req.message());
    }
}
