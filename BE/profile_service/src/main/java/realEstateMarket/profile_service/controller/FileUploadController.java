package realEstateMarket.profile_service.controller;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.core.io.FileSystemResource;
import realEstateMarket.profile_service.service.WorkflowSession;
import java.nio.file.*;
import java.util.*;
import java.io.*;
@CrossOrigin(originPatterns="*")
@RestController
@RequestMapping("/api/uploads")
@RequiredArgsConstructor
public class FileUploadController {
    private final WorkflowSession sessions;
    private final Path directory = Path.of("uploads", "kyc").toAbsolutePath().normalize();
    @PostMapping("/image")
    public String upload(@RequestParam("file") MultipartFile file, @RequestHeader("Authorization") String token) throws IOException {
        var account = sessions.account(token);
        String type = file.getContentType();
        if (type == null || !Set.of("image/jpeg","image/png","image/webp").contains(type) || file.isEmpty() || file.getSize() > 10L*1024*1024) throw new IllegalArgumentException("Chỉ nhận JPG, PNG, WEBP tối đa 10 MB.");
        byte[] content = file.getBytes();
        String signature = new String(content,0,Math.min(12,content.length),java.nio.charset.StandardCharsets.ISO_8859_1);
        boolean valid = switch(type) {
            case "image/jpeg" -> content.length>=3 && content[0]==(byte)255 && content[1]==(byte)216 && content[2]==(byte)255;
            case "image/png" -> signature.startsWith("\u0089PNG\r\n\u001a\n");
            default -> signature.startsWith("RIFF") && signature.endsWith("WEBP");
        };
        if (!valid) throw new IllegalArgumentException("Nội dung ảnh không hợp lệ.");
        Files.createDirectories(directory);
        String id = UUID.randomUUID().toString();
        Files.write(directory.resolve(id),content,StandardOpenOption.CREATE_NEW);
        var metadata = new Properties(); metadata.setProperty("owner",account.get("id").toString());metadata.setProperty("type",type);
        try (var out = Files.newOutputStream(directory.resolve(id+".properties"))) { metadata.store(out,null); }
        return "/api/uploads/files/"+id;
    }
    @GetMapping("/files/{id}")
    public ResponseEntity<FileSystemResource> download(@PathVariable String id,@RequestHeader("Authorization") String token) throws IOException {
        UUID.fromString(id);var account=sessions.account(token);var metadata=new Properties();
        try(var input=Files.newInputStream(directory.resolve(id+".properties"))) { metadata.load(input); }
        if (!"ADMIN".equals(account.get("role")) && !metadata.getProperty("owner").equals(account.get("id"))) throw new org.springframework.web.server.ResponseStatusException(HttpStatus.FORBIDDEN);
        return ResponseEntity.ok().header("Cache-Control","no-store").header("X-Content-Type-Options","nosniff").contentType(MediaType.parseMediaType(metadata.getProperty("type"))).body(new FileSystemResource(directory.resolve(id)));
    }
}
