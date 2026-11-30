package fpt.su26.exe101.backend.modules.feedback.controller;

import fpt.su26.exe101.backend.modules.feedback.dto.request.FeedbackRequest;
import fpt.su26.exe101.backend.modules.feedback.service.FeedbackService;
import fpt.su26.exe101.backend.modules.auth.entity.Account;
import fpt.su26.exe101.backend.modules.auth.service.AccountService;
import fpt.su26.exe101.backend.base.exception.ErrorCode;
import fpt.su26.exe101.backend.base.response.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import jakarta.validation.Valid;

import java.io.IOException;

@RestController
@RequestMapping("/api/feedbacks")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Feedback API", description = "API for managing user feedbacks and images")
public class FeedbackController {

    private final FeedbackService feedbackService;
    private final AccountService accountService;

    @Operation(summary = "Upload feedback with image", description = "Uploads a user's feedback along with an optional image to Cloudinary and saves it to DB")
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<Void>> createFeedback(
            @Valid @ModelAttribute FeedbackRequest request,
            @RequestParam(value = "image", required = false) MultipartFile imageFile,
            @AuthenticationPrincipal UserDetails userDetails) {
        try {
            Account account = accountService.getAccountByEmail(userDetails.getUsername());
            feedbackService.createFeedback(request, imageFile, account);
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(ApiResponse.success(null, "Feedback received"));
        } catch (IOException e) {
            log.error("[FEEDBACK] Request failed while saving feedback | errorType={}",
                    e.getClass().getSimpleName(), e);
            return ResponseEntity.internalServerError().body(ApiResponse.error(
                    ErrorCode.UNEXPECTED_ERROR.getCode(), "Unable to save feedback.", null));
        }
}
}
