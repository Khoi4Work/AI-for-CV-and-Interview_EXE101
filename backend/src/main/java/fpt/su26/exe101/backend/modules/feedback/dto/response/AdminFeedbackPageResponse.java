package fpt.su26.exe101.backend.modules.feedback.dto.response;

import java.util.List;

public record AdminFeedbackPageResponse(
        List<AdminFeedbackResponse> content,
        long totalElements,
        int page,
        int size
) {}
