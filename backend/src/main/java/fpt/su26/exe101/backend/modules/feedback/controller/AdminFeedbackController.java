package fpt.su26.exe101.backend.modules.feedback.controller;

import fpt.su26.exe101.backend.base.response.ApiResponse;
import fpt.su26.exe101.backend.base.exception.ApiException;
import fpt.su26.exe101.backend.base.exception.ErrorCode;
import fpt.su26.exe101.backend.modules.feedback.dto.request.UpdateFeedbackStatusRequest;
import fpt.su26.exe101.backend.modules.feedback.dto.response.AdminFeedbackPageResponse;
import fpt.su26.exe101.backend.modules.feedback.dto.response.AdminFeedbackResponse;
import fpt.su26.exe101.backend.modules.feedback.entity.enums.FeedbackStatus;
import fpt.su26.exe101.backend.modules.feedback.service.FeedbackService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/feedbacks")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminFeedbackController {
    private final FeedbackService feedbackService;

    @GetMapping
    public ResponseEntity<ApiResponse<AdminFeedbackPageResponse>> list(
            @RequestParam(defaultValue = "") String search,
            @RequestParam(defaultValue = "") String category,
            @RequestParam(required = false) FeedbackStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        if (page < 0 || size < 1 || size > 100) {
            throw new ApiException(ErrorCode.INVALID_INPUT, "Phân trang không hợp lệ.");
        }
        LocalDateTime fromDate = from == null ? null : from.atStartOfDay();
        LocalDateTime toDate = to == null ? null : to.plusDays(1).atStartOfDay();
        Page<AdminFeedbackResponse> feedbackPage = feedbackService
                .getAdminFeedback(search, category, status, fromDate, toDate, PageRequest.of(page, size))
                .map(AdminFeedbackResponse::from);
        AdminFeedbackPageResponse response = new AdminFeedbackPageResponse(
                feedbackPage.getContent(), feedbackPage.getTotalElements(), feedbackPage.getNumber(), feedbackPage.getSize());
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<AdminFeedbackResponse>> get(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.success(AdminFeedbackResponse.from(feedbackService.getFeedbackById(id))));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<AdminFeedbackResponse>> updateStatus(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateFeedbackStatusRequest request) {
        FeedbackStatus status = request.status();
        return ResponseEntity.ok(ApiResponse.success(
                AdminFeedbackResponse.from(feedbackService.updateStatus(id, status))));
    }
}
