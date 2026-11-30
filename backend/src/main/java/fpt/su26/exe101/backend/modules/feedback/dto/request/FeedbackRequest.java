package fpt.su26.exe101.backend.modules.feedback.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.*;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FeedbackRequest {
    @NotBlank(message = "Category is required")
    @Size(max = 30, message = "Category is too long")
    private String category;

    @NotBlank(message = "Content is required")
    @Size(max = 1000, message = "Content must not exceed 1000 characters")
    private String content;

    @Size(max = 500, message = "Page URL must not exceed 500 characters")
    private String pageUrl;
}
