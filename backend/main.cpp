#include "httplib.h"
#include "json.hpp"
#include <iostream>
#include <chrono>
#include <ctime>
using json = nlohmann::json;
using namespace httplib;

int alarm_h = -1, alarm_m = -1, alarm_s = -1;
bool alarm_triggered = false;

void setCORS(Response& res) {
    res.set_header("Access-Control-Allow-Origin", "*");
    res.set_header("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
    res.set_header("Access-Control-Allow-Headers", "Content-Type, Accept, Origin");
}

int main() {
    Server svr;

    svr.Options(".*", [](const Request&, Response& res) {
        setCORS(res);
        res.set_content("", "text/plain");
    });

    svr.Get("/time", [](const Request&, Response& res) {
        setCORS(res);
        auto now = std::chrono::system_clock::now();
        std::time_t t = std::chrono::system_clock::to_time_t(now);
        std::tm* lt = std::localtime(&t);
        json body = {
            {"hours",   lt->tm_hour},
            {"minutes", lt->tm_min},
            {"seconds", lt->tm_sec}
        };
        res.set_content(body.dump(), "application/json");
    });

    svr.Post("/setalarm", [](const Request& req, Response& res) {
        setCORS(res);
        auto body = json::parse(req.body);
        alarm_h = body["hours"];
        alarm_m = body["minutes"];
        alarm_s = body["seconds"];
        alarm_triggered = false;
        std::cout << "Alarm set: " << alarm_h << ":" << alarm_m << ":" << alarm_s << std::endl;
        res.set_content("{\"status\":\"ok\"}", "application/json");
    });

    svr.Get("/alarm", [](const Request&, Response& res) {
        setCORS(res);
        auto now = std::chrono::system_clock::now();
        std::time_t t = std::chrono::system_clock::to_time_t(now);
        std::tm* lt = std::localtime(&t);
        if (!alarm_triggered && alarm_h == lt->tm_hour &&
            alarm_m == lt->tm_min && alarm_s == lt->tm_sec) {
            alarm_triggered = true;
            res.set_content("{\"ring\":true}", "application/json");
        } else {
            res.set_content("{\"ring\":false}", "application/json");
        }
    });

    svr.Delete("/alarm", [](const Request&, Response& res) {
        setCORS(res);
        alarm_h = alarm_m = alarm_s = -1;
        alarm_triggered = false;
        res.set_content("{\"status\":\"cancelled\"}", "application/json");
    });

    std::cout << "Server running on http://localhost:8080" << std::endl;
    svr.listen("0.0.0.0", 8080);
}