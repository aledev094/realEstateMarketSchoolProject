package realEstateMarket.payment_service.service;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.MultiFormatWriter;
import com.google.zxing.WriterException;
import com.google.zxing.common.BitMatrix;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;

@Service
public class QrImageService {
    public byte[] png(String payload) {
        if (payload == null || payload.isBlank())
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Transaction has no QR code");
        try {
            BitMatrix bits = new MultiFormatWriter().encode(payload, BarcodeFormat.QR_CODE, 360, 360);
            BufferedImage picture = new BufferedImage(bits.getWidth(),bits.getHeight(),BufferedImage.TYPE_INT_RGB);
            for (int x=0;x<bits.getWidth();x++) for(int y=0;y<bits.getHeight();y++)
                picture.setRGB(x,y,bits.get(x,y)?0x000000:0xffffff);
            ByteArrayOutputStream output = new ByteArrayOutputStream();
            ImageIO.write(picture,"png",output);
            return output.toByteArray();
        } catch (WriterException | IOException ex) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,"Unable to generate QR image",ex);
        }
    }
}
