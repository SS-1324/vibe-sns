package com.vibesns.site.controller;

import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.filter.ShallowEtagHeaderFilter;

/** 공개 페이지 응답에 내용 지문(ETag)을 붙인다. 다시 온 방문자에게는 바뀌지 않았으면 본문을 보내지 않는다 (304) */
@Configuration
public class PageCacheConfig {

    @Bean
    FilterRegistrationBean<ShallowEtagHeaderFilter> pageEtagFilter() {
        FilterRegistrationBean<ShallowEtagHeaderFilter> filter = new FilterRegistrationBean<>(new ShallowEtagHeaderFilter());
        filter.addUrlPatterns("/api/v1/pages/*");
        return filter;
    }
}
