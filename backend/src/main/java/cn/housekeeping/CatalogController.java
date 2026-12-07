package cn.housekeeping;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.ArrayList;
import java.util.HashSet;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/services")
@CrossOrigin(origins = {"http://localhost:5173", "http://127.0.0.1:5173"})
public class CatalogController {
    private final CatalogMapper db;
    public CatalogController(CatalogMapper db) { this.db = db; }
    public record Pricing(String serviceCode, String billingMode, String currency,
                          BigDecimal areaUnitPrice, List<CatalogMapper.TimePackage> packages,
                          List<String> priorityRoomCodes, String priorityInstruction, List<CatalogMapper.Extra> extras) {}
    private static final List<String> ROOMS = List.of("living","kitchen","bath","balcony","bed1","bed2","bed3","study");
    public record ExtraInput(String code, Integer quantity) {}
    public record ExtraLine(String code,String name,String unit,int quantity,BigDecimal unitPrice,BigDecimal subtotal) {}
    public record Input(String packageCode, BigDecimal area, String priorityRoom, String priorityNote,
                        List<ExtraInput> extras) {}
    public record Quote(String serviceCode, String billingMode, String currency, String packageCode,
                        BigDecimal quantity, String unit, BigDecimal unitPrice, BigDecimal total,
                        String priorityRoom,String priorityNote,String priorityInstruction,BigDecimal baseAmount,
                        List<ExtraLine> extraLines, BigDecimal extrasAmount) {}
    public record ApiError(String code, String message) {}
    private static class Rejection extends RuntimeException {
        final int status;
        final String code;
        Rejection(int status, String code, String message) {
            super(message); this.status = status; this.code = code;
        }
    }
    private Rejection notFound() { return new Rejection(404, "SERVICE_NOT_FOUND", "没有这个服务项目"); }
    @ExceptionHandler(Rejection.class)
    ResponseEntity<ApiError> reject(Rejection e) {
        return ResponseEntity.status(e.status).body(new ApiError(e.code, e.getMessage()));
    }
    @ExceptionHandler(HttpMessageNotReadableException.class)
    ResponseEntity<ApiError> badJson() {
        return ResponseEntity.badRequest().body(new ApiError("INVALID_BODY", "请检查 JSON 字段及数据类型"));
    }
    @GetMapping
    public List<CatalogMapper.ServiceType> list() { return db.list(); }
    @GetMapping("/{code}")
    public CatalogMapper.ServiceType detail(@PathVariable String code) {
        var result = db.detail(code);
        if (result == null) throw notFound();
        return result;
    }
    @GetMapping("/{code}/pricing")
    @Transactional(readOnly = true)
    public Pricing pricing(@PathVariable String code) {
        var rule = db.rule(code);
        if (rule == null) throw notFound();
        return new Pricing(code, rule.billingMode(), "CNY", rule.areaUnitPrice(),
                rule.billingMode().equals("TIME_PACKAGE") ? db.packages(code) : List.of(),
                ROOMS, rule.billingMode().equals("TIME_PACKAGE") ? "在套餐时长内先做所选区域" : "全屋按清单完成，交单前核对所选区域",
                db.extras(code));
    }
    @PostMapping("/{code}/quote")
    @Transactional(readOnly = true)
    public Quote quote(@PathVariable String code, @RequestBody Input input) {
        var rule = pricing(code);
        if (rule.billingMode().equals("TIME_PACKAGE")) {
            if (input.area() != null || input.packageCode() == null || input.packageCode().isBlank())
                throw new Rejection(400, "PACKAGE_REQUIRED", "日常保洁只需选择时长套餐");
            var pack = rule.packages().stream().filter(p -> p.code().equals(input.packageCode())).findFirst()
                    .orElseThrow(() -> new Rejection(400, "PACKAGE_NOT_FOUND", "该服务没有所选套餐"));
            return finish(rule,input,pack.code(),BigDecimal.ONE,"套餐",pack.price(),pack.price());
        }
        var area = input.area();
        if (input.packageCode() != null || area == null || area.signum() <= 0
                || area.compareTo(BigDecimal.valueOf(1000)) > 0 || area.stripTrailingZeros().scale() > 2)
            throw new Rejection(400, "INVALID_AREA", "请只填写面积：大于 0、不超过 1000 平方米，最多两位小数");
        var total = area.multiply(rule.areaUnitPrice()).setScale(2, RoundingMode.HALF_UP);
        return finish(rule,input,null,area,"平方米",rule.areaUnitPrice(),total);
    }
    private Quote finish(Pricing rule, Input input, String pack, BigDecimal quantity, String unit,
                         BigDecimal unitPrice, BigDecimal base) {
        var room = input.priorityRoom();
        var note = input.priorityNote() == null ? "" : input.priorityNote().strip();
        if (room != null && !ROOMS.contains(room))
            throw new Rejection(400,"INVALID_PRIORITY_ROOM","请选择一个有效的优先区域，或不选择");
        if ((!note.isEmpty() && room == null) || note.codePointCount(0,note.length()) > 120)
            throw new Rejection(400,"INVALID_PRIORITY_NOTE","备注须关联优先区域，最多 120 个字");
        var lines = new ArrayList<ExtraLine>();
        var seen = new HashSet<String>();
        var amount = BigDecimal.ZERO.setScale(2);
        if (input.extras() != null) for (var item : input.extras()) {
            if (item == null || item.code() == null || item.quantity() == null || item.quantity()<1 || item.quantity()>9)
                throw new Rejection(400,"INVALID_EXTRA","每项须提供编码和 1 至 9 的整数数量");
            if (!seen.add(item.code())) throw new Rejection(400,"DUPLICATE_EXTRA","同一专项请合并数量");
            var option = rule.extras().stream().filter(e -> e.code().equals(item.code())).findFirst()
                    .orElseThrow(() -> new Rejection(400,"INVALID_EXTRA","当前服务没有这个专项"));
            if (option.included()) throw new Rejection(400,"EXTRA_INCLUDED","该专项已包含，无需加购");
            var subtotal = option.unitPrice().multiply(BigDecimal.valueOf(item.quantity()));
            lines.add(new ExtraLine(option.code(),option.name(),option.unit(),item.quantity(),option.unitPrice(),subtotal));
            amount = amount.add(subtotal);
        }
        return new Quote(rule.serviceCode(),rule.billingMode(),rule.currency(),pack,quantity,unit,unitPrice,
                base.add(amount),room,note.isEmpty()?null:note,room==null?null:rule.priorityInstruction(),base,lines,amount);
    }
}
