package com.vibesns.member.mapper;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

@Mapper
public interface MemberMapper {

    void insert(MemberRow member);

    MemberRow findById(@Param("memberId") Long memberId);

    MemberRow findByHandle(@Param("handle") String handle);

    boolean existsByHandle(@Param("handle") String handle);
}
