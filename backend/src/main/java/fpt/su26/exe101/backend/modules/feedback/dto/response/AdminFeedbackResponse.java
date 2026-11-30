package fpt.su26.exe101.backend.modules.feedback.dto.response;

import fpt.su26.exe101.backend.modules.feedback.entity.Feedback;
import fpt.su26.exe101.backend.modules.feedback.entity.enums.FeedbackStatus;

import java.time.LocalDateTime;
import java.util.UUID;

public record AdminFeedbackResponse(
        UUID id,
        UUID accountId,
        String userEmail,
        String category,
        String content,
        String imageUrl,
        String pageUrl,
        FeedbackStatus status,
        LocalDateTime createdAt
) {
    public static AdminFeedbackResponse from(Feedback feedback) {
        return new AdminFeedbackResponse(
                feedback.getId(),
                feedback.getAccountId(),
                feedback.getUserEmail() == null ? feedback.getUserName() : feedback.getUserEmail(),
                feedback.getCategory(),
                feedback.getContent(),
                feedback.getImageUrl(),
                feedback.getPageUrl(),
                feedback.getStatus(),
                feedback.getCreatedAt());
    }
}
