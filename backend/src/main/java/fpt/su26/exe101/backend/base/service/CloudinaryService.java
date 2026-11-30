package fpt.su26.exe101.backend.base.service;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Map;
import java.util.UUID;

@Service
public class CloudinaryService {
    private static final Logger log = LoggerFactory.getLogger(CloudinaryService.class);
    private final Cloudinary cloudinary;

    public CloudinaryService(@Value("${cloudinary.url}") String cloudinaryUrl) {
        this.cloudinary = new Cloudinary(cloudinaryUrl);
    }

    public String uploadImage(MultipartFile file) throws IOException {
        if (file == null || file.isEmpty()) {
            log.warn("[ASSET] Image upload rejected | reason=empty_file");
            throw new IllegalArgumentException("File cannot be empty");
        }

        try {
            log.info("[ASSET] Image upload started | provider=cloudinary | sizeBytes={} | contentType={}",
                    file.getSize(), file.getContentType());

            Map<?, ?> result = cloudinary.uploader().upload(file.getBytes(), ObjectUtils.asMap(
                    "resource_type", "image",
                    "folder", "smartfolio/feedback",
                    "public_id", UUID.randomUUID().toString()));
            Object secureUrl = result.get("secure_url");
            if (!(secureUrl instanceof String imageUrl) || imageUrl.isBlank()) {
                throw new IOException("Cloudinary did not return a secure image URL");
            }

            log.info("[ASSET] Image upload completed | provider=cloudinary | sizeBytes={}", file.getSize());
            return imageUrl;
        } catch (IOException e) {
            log.error("[ASSET] Image upload failed | provider=cloudinary | errorType={}",
                    e.getClass().getSimpleName());
            throw e;
        }
    }
}
