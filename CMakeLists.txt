cmake_minimum_required(VERSION 3.16)
project(CollegeEventManagement VERSION 1.0.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

# Find required packages
find_package(Threads REQUIRED)
find_package(OpenSSL REQUIRED)

# Find libpqxx
find_library(PQXX_LIB pqxx REQUIRED)
find_library(PQ_LIB pq REQUIRED)

# Include directories
include_directories(${CMAKE_SOURCE_DIR}/crow/include)

# Executable
add_executable(college_event_server
    src/main.cpp
)

# Link libraries
target_link_libraries(college_event_server
    ${PQXX_LIB}
    ${PQ_LIB}
    OpenSSL::SSL
    OpenSSL::Crypto
    Threads::Threads
)

if (WIN32)
    # Use compiler-appropriate Winsock libraries on Windows.
    if (MINGW)
        target_link_libraries(college_event_server ws2_32 mswsock)
    else()
        target_link_libraries(college_event_server ws2_32.lib mswsock.lib)
    endif()
endif()

# Compiler flags
target_compile_options(college_event_server PRIVATE
    -O2
    -Wall
    -Wextra
)

message(STATUS "Build configured for College Event Management System")
message(STATUS "Run: cmake -B build && cmake --build build")
message(STATUS "Then: ./build/college_event_server")
