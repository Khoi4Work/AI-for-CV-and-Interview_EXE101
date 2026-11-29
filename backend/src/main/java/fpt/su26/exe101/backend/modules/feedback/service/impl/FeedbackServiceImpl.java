package fpt.su26.exe101.backend.modules.feedback.service.impl;
import fpt.su26.exe101.backend.base.service.CloudinaryService;
import fpt.su26.exe101.backend.base.exception.ApiException;
import fpt.su26.exe101.backend.base.exception.ErrorCode;
import fpt.su26.exe101.backend.modules.auth.entity.Account;
import fpt.su26.exe101.backend.modules.feedback.dto.request.FeedbackRequest;
import fpt.su26.exe101.backend.modules.feedback.entity.Feedback;
import fpt.su26.exe101.backend.modules.feedback.entity.enums.FeedbackStatus;
import fpt.su26.exe101.backend.modules.feedback.repository.FeedbackRepository;
import fpt.su26.exe101.backend.modules.feedback.service.FeedbackService;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class FeedbackServiceImpl implements FeedbackService {

    private final FeedbackRepository feedbackRepository;
    private final CloudinaryService cloudinaryService;

    @Transactional
    public Feedback createFeedback(FeedbackRequest request, MultipartFile imageFile, Account account) throws IOException {
        if (!Set.of("bug", "ui", "performance", "idea", "question", "content", "other")
                .contains(request.getCategory())) {
            throw new ApiException(ErrorCode.INVALID_INPUT, "Loại góp ý không hợp lệ.");
        }
        boolean hasImage = imageFile != null && !imageFile.isEmpty();

        String imageUrl = null;
        if (imageFile != null && !imageFile.isEmpty()) {
            imageUrl = cloudinaryService.uploadImage(imageFile);
        }

        Feedback feedback = Feedback.builder()
                .userName(account.getEmail())
                .accountId(account.getId())
                .userEmail(account.getEmail())
                .category(request.getCategory())
                .content(request.getContent())
                .imageUrl(imageUrl)
                .pageUrl(request.getPageUrl())
                .status(FeedbackStatus.NEW)
                .build();

        Feedback saved = feedbackRepository.save(feedback);
        log.info("[FEEDBACK] Submitted | feedbackId={} | category={} | attachmentPresent={}",
                saved.getId(), saved.getCategory(), hasImage);
        return saved;
    }

    @Transactional(readOnly = true)
    public Page<Feedback> getAdminFeedback(String search, String category, FeedbackStatus status,
                                           LocalDateTime fromDate, LocalDateTime toDate, Pageable pageable) {
        String normalizedSearch = search == null ? "" : search.trim();
        String normalizedCategory = category == null || category.isBlank() ? "" : category.trim().toLowerCase(Locale.ROOT);
        if (!normalizedCategory.isEmpty() && !Set.of("bug", "ui", "performance", "idea", "question", "content", "other")
                .contains(normalizedCategory)) {
            throw new ApiException(ErrorCode.INVALID_INPUT, "Loại góp ý không hợp lệ.");
        }
        if (fromDate != null && toDate != null && fromDate.isAfter(toDate)) {
            throw new ApiException(ErrorCode.INVALID_INPUT, "Khoảng ngày lọc không hợp lệ.");
        }
        Specification<Feedback> specification = (root, query, criteriaBuilder) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (!normalizedSearch.isEmpty()) {
                String pattern = "%" + normalizedSearch.toLowerCase(Locale.ROOT) + "%";
                var emailOrName = criteriaBuilder.coalesce(root.<String>get("userEmail"), root.<String>get("userName"));
                predicates.add(criteriaBuilder.or(
                        criteriaBuilder.like(criteriaBuilder.lower(root.<String>get("content")), pattern),
                        criteriaBuilder.like(criteriaBuilder.lower(emailOrName), pattern)));
            }
            if (!normalizedCategory.isEmpty()) {
                predicates.add(criteriaBuilder.equal(root.get("category"), normalizedCategory));
            }
            if (status != null) {
                predicates.add(criteriaBuilder.equal(root.get("status"), status));
            }
            if (fromDate != null) {
                predicates.add(criteriaBuilder.greaterThanOrEqualTo(root.get("createdAt"), fromDate));
            }
            if (toDate != null) {
                predicates.add(criteriaBuilder.lessThan(root.get("createdAt"), toDate));
            }

            return criteriaBuilder.and(predicates.toArray(Predicate[]::new));
        };
        Pageable sortedPageable = PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(),
                Sort.by(Sort.Direction.DESC, "createdAt"));
        return feedbackRepository.findAll(specification, sortedPageable);
    }

    @Transactional(readOnly = true)
    public Feedback getFeedbackById(UUID id) {
        return feedbackRepository.findById(id)
                .orElseThrow(() -> new ApiException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy góp ý."));
    }

    @Transactional
    public Feedback updateStatus(UUID id, FeedbackStatus status) {
        if (status == null) {
            throw new ApiException(ErrorCode.INVALID_INPUT, "Trạng thái góp ý là bắt buộc.");
        }
        Feedback feedback = getFeedbackById(id);
        feedback.setStatus(status);
        return feedbackRepository.save(feedback);
    }
}
