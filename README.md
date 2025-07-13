# WWPanel 后端api - Document
没有什么好介绍的...
## Part 1. Auth
### Login - /api/auth/login
- Method - ``POST``
- Param - ``username`` ``password``<br/><br/>
**Example:**
````
{
    "username": "admin",
    "password": "Admin1145_"
}
````
- Response - ``status`` ``message`` ``data``<br/><br/>
**Example:**
````
{
    "status": 200,
    "message": "Login Successfully"
    "data": {
        "errors": {}
    }
}
````
### Register - /api/auth/register
- Method - ``POST``
- Param - ``username`` ``password`` ``confirm_password``<br/><br/>
**Example:**
````
{
    "username": "admin",
    "password": "Admin1145_",
    "confirm_password": "Admin1145_"
}
````
- Response - ``status`` ``message`` ``data``<br/><br/>
**Example:**
````
{
    "status": 200
    "message": "Register Successfully"
    "data": {
        "errors": {}
    }
}
````
## Part 2. System
### cpu - /api/system/cpu
- Method - ``GET``
- Response - ``status`` ``message`` ``data``<br/><br/>
**Example:**
````
{
    "status": 200,
    "message": "CPU Info",
    "data": {
        "cpu": {
            "info": {
                "model": "Intel(R) Core(TM) i7-14700KF",
                "speed": 3417,
                "times": {
                    "user": 164046,
                    "nice": 0, 
                    "sys":227968,
                    "idle": 11064234,
                    "irq": 23312
                }
            },
            "resources": {
                "idle": 13360,
                "total": 14095,
                "usage": "0.05"
            }
        }
    }
}
````
### machine - /api/system/machine
- Method - ``GET``
- Response - ``status`` ``message`` ``data``<br/><br/>
**Example:**
````
{
    "status": 200,
    "message": "Machine Info",
    "data": {
        "machine": {
            "info": {
                "machine": "x86_64"
            }
        }
    }
}
````
### memory - /api/system/memory
- Method - ``GET``
- Response - ``status`` ``message`` ``data``<br/><br/>
**Example:**
````
{
    "status": 200,
    "message": "Memory Info",
    "data": {
        "memory": {
            "resources": {
                "total": "65299.93",
                "free": "42239.39",
                "usage": 23060.54,
                "percent": "0.35"
            }
        }
    }
}
````
### platform - /api/system/platform
- Method - ``GET``
- Response - ``status`` ``message`` ``data``<br/><br/>
**Example:**
````
{
    "status": 200,
    "message": "Platform Info",
    "data": {
        "platform": {
            "info": {
                "platform": "win32"
            }
        }
    }
}
````
### release - /api/system/release
- Method - ``GET``
- Response - ``status`` ``message`` ``data``<br/><br/>
**Example:**
````
{
    "status": 200,
    "message": "Release Info",
    "data": {
        "release": {
            "info": {
                "os": "10.0.26200"
            }
        }
    }
}
````
### type - /api/system/type
- Method - ``GET``
- Response - ``status`` ``message`` ``data``<br/><br/>
**Example:**
````
{
    "status": 200,
    "message": "Type Info",
    "data": {
        "type": {
            "info": {
                "type": "Windows_NT"
            }
        }
    }
}
````
### uptime - /api/system/uptime
- Method - ``GET``
- Response - ``status`` ``message`` ``data``<br/><br/>
**Example:**
````
{
    "status": 200,
    "message": "Uptime Info",
    "data": {
        "uptime": {
            "info": {
                "uptime":14820.187
            }
        }
    }
}
````