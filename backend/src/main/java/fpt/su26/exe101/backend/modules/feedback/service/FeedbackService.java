package fpt.su26.exe101.backend.modules.feedback.service;

import fpt.su26.exe101.backend.modules.feedback.dto.request.FeedbackRequest;
import fpt.su26.exe101.backend.modules.feedback.entity.Feedback;
import fpt.su26.exe101.backend.modules.feedback.entity.enums.FeedbackStatus;
import fpt.su26.exe101.backend.modules.auth.entity.Account;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.UUID;

public interface FeedbackService {
    Feedback createFeedback(FeedbackRequest request, MultipartFile imageFile, Account account) throws IOException;

    Page<Feedback> getAdminFeedback(String search, String category, FeedbackStatus status,
                                   LocalDateTime fromDate, LocalDateTime toDate, Pageable pageable);

    Feedback getFeedbackById(UUID id);

    Feedback updateStatus(UUID id, FeedbackStatus status);
}
