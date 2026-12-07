package cn.housekeeping;

import java.math.BigDecimal;
import java.util.List;
import org.apache.ibatis.annotations.*;

@Mapper
public interface CatalogMapper {
    record ServiceType(String code, String name, String billingMode, String description) {}
    record TimePackage(String code, int hours, BigDecimal price) {}
    record PriceRule(String billingMode, BigDecimal areaUnitPrice) {}
    record Extra(String code, String name, String description, String unit, BigDecimal unitPrice, boolean included) {}
    @Select("SELECT code,name,description,unit,IF(included,0,unit_price),included FROM service_extra WHERE service_code=#{code} ORDER BY code")
    List<Extra> extras(String code);
    String FIELDS = "SELECT code,name,billing_mode,description FROM cleaning_service ";
    @Select(FIELDS + "ORDER BY sort_order,code")
    List<ServiceType> list();
    @Select(FIELDS + "WHERE code=#{code}")
    ServiceType detail(String code);
    @Select("SELECT billing_mode,area_unit_price FROM cleaning_service WHERE code=#{code}")
    PriceRule rule(String code);
    @Select("SELECT code,hours,price FROM time_package WHERE service_code=#{code} ORDER BY hours,code")
    List<TimePackage> packages(String code);
}
