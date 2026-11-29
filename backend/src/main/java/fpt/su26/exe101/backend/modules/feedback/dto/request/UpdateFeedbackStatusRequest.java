package fpt.su26.exe101.backend.modules.feedback.dto.request;

import fpt.su26.exe101.backend.modules.feedback.entity.enums.FeedbackStatus;
import jakarta.validation.constraints.NotNull;

public record UpdateFeedbackStatusRequest(@NotNull FeedbackStatus status) {}
