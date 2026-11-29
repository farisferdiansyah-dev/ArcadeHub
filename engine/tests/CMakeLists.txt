if(POLICY CMP0135)
  cmake_policy(SET CMP0135 NEW)
endif()

include(FetchContent)

FetchContent_Declare(
  googletest
  GIT_REPOSITORY https://github.com/google/googletest.git
  GIT_TAG        v1.14.0 # f8d7d77c06936315286eb55f8de22cd23c188571
  GIT_SHALLOW    TRUE
)

set(gtest_force_shared_crt ON CACHE BOOL "" FORCE)
FetchContent_MakeAvailable(googletest)

add_executable(engine_test
    engine_test.cpp
)

target_link_libraries(engine_test PRIVATE
    arcade_engine_core
    GTest::gtest_main
)

include(GoogleTest)
gtest_discover_tests(engine_test)
