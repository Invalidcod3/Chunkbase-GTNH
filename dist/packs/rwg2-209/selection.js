// amidst-cpu-optimizer-v1: exact constants and CellNoise low bits
"use strict";
let $rt_seed = 2463534242,
$rt_nextId = () => {
    let x = $rt_seed;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    $rt_seed = x;
    return x;
},
$rt_wrapFunction0 = f => function() {
    return f(this);
},
$rt_wrapFunction1 = f => function(p1) {
    return f(this, p1);
},
$rt_wrapFunction3 = f => function(p1, p2, p3) {
    return f(this, p1, p2, p3);
},
$rt_mainStarter = f => (args, callback) => {
    if (!args) {
        args = [];
    }
    let javaArgs = $rt_createArray($rt_objcls(), args.length);
    for (let i = 0;i < args.length;++i) {
        javaArgs.data[i] = $rt_str(args[i]);
    }
    $rt_startThread(() => {
        f.call(null, javaArgs);
    }, callback);
},
$rt_eraseClinit = target => target.$clinit = () => {
},
$dbg_class = obj => {
    let cls = obj.constructor;
    let arrayDegree = 0;
    while (cls[$rt_meta] && cls[$rt_meta].item) {
        ++arrayDegree;
        cls = cls[$rt_meta].item;
    }
    let clsName = "";
    if (cls[$rt_meta].primitiveKind !== 0) {
        clsName = cls[$rt_meta].name;
    } else {
        clsName = cls[$rt_meta] ? cls[$rt_meta].name || "a/" + cls.name : "@" + cls.name;
    }
    while (arrayDegree-- > 0) {
        clsName += "[]";
    }
    return clsName;
},
$rt_classWithoutFields = superclass => {
    if (superclass === 0) {
        return function() {
        };
    }
    if (superclass === void 0) {
        superclass = $rt_objcls();
    }
    return function() {
        superclass.call(this);
    };
},
$rt_meta = Symbol("teavm_meta"),
$rt_cls = cls => {
    if (cls[$rt_meta].classObject === null) {
        cls[$rt_meta].classObject = jl_Class_createClass(cls);
    }
    return cls[$rt_meta].classObject;
},
$rt_objcls = () => jl_Object,
$rt_getThread = () => {
    {
        return jl_Thread_currentThread();
    }
},
$rt_setThread = t => {
    {
        return jl_Thread_setCurrentThread(t);
    }
},
$rt_callWithReceiver = f => function() {
    return f.apply(null, [this].concat(Array.prototype.slice.call(arguments)));
},
$rt_newClassMetadata = source => {
    return Object.assign({ name : null, binaryName : null, parent : null, superinterfaces : [], modifiers : 0, primitiveKind : 0, itemType : null, arrayType : null, enclosingClass : null, declaringClass : null, simpleName : null, clinit : () => {
    }, constructor : null, enumConstants : () => null, resolvedEnumConstants : null, reflection : null, classObject : null, assignableCache : null, valueToObject : o => o, objectToValue : o => o }, source || {  });
},
$rt_createPrimitiveCls = (name, binaryName, kind, config) => {
    let cls = () => {
    };
    let meta = $rt_newClassMetadata({ name : name, binaryName : binaryName, modifiers : 1 | 1 << 4, primitiveKind : kind });
    cls[$rt_meta] = meta;
    if (typeof config === 'function') {
        config(meta);
    }
    return cls;
},
$rt_booleancls = $rt_createPrimitiveCls("boolean", "Z", 1, meta => {
}),
$rt_bytecls = $rt_createPrimitiveCls("byte", "B", 2, meta => {
    {
        meta.valueToObject = o => jl_Byte_valueOf(o);
    }
}),
$rt_shortcls = $rt_createPrimitiveCls("short", "S", 3, meta => {
}),
$rt_charcls = $rt_createPrimitiveCls("char", "C", 4, meta => {
}),
$rt_intcls = $rt_createPrimitiveCls("int", "I", 5, meta => {
    {
        meta.valueToObject = o => jl_Integer_valueOf(o);
    }
}),
$rt_longcls = $rt_createPrimitiveCls("long", "J", 6, meta => {
    {
        meta.valueToObject = o => jl_Long_valueOf(o);
    }
}),
$rt_floatcls = $rt_createPrimitiveCls("float", "F", 7, meta => {
    {
        meta.valueToObject = o => jl_Float_valueOf(o);
    }
}),
$rt_doublecls = $rt_createPrimitiveCls("double", "D", 8, meta => {
}),
$rt_voidcls = $rt_createPrimitiveCls("void", "V", 9),
$rt_numberConversionBuffer = new ArrayBuffer(16),
$rt_numberConversionFloatArray = new Float32Array($rt_numberConversionBuffer),
$rt_numberConversionIntArray = new Int32Array($rt_numberConversionBuffer),
$rt_floatToRawIntBits = n => {
    $rt_numberConversionFloatArray[0] = n;
    return $rt_numberConversionIntArray[0];
},
$rt_intBitsToFloat = n => {
    $rt_numberConversionIntArray[0] = n;
    return $rt_numberConversionFloatArray[0];
},
$rt_compare = (a, b) => a === b ? 0 : a < b ?  -1 : 1,
$rt_compare_less = (a, b) => a === b ? 0 : a > b ? 1 :  -1,
$rt_imul = Math.imul || function(a, b) {
    let ah = a >>> 16 & 0xFFFF;
    let al = a & 0xFFFF;
    let bh = b >>> 16 & 0xFFFF;
    let bl = b & 0xFFFF;
    return al * bl + (ah * bl + al * bh << 16 >>> 0) | 0;
},
$rt_udiv = (a, b) => (a >>> 0) / (b >>> 0) >>> 0,
$rt_umod = (a, b) => (a >>> 0) % (b >>> 0) >>> 0,
$rt_ucmp = (a, b) => {
    a >>>= 0;
    b >>>= 0;
    return a < b ?  -1 : a > b ? 1 : 0;
},
Long_ZERO = BigInt(0),
Long_create = (lo, hi) => BigInt.asIntN(64, BigInt.asUintN(64, BigInt(lo)) | BigInt.asUintN(64, BigInt(hi) << BigInt(32))),
Long_fromInt = val => BigInt.asIntN(64, BigInt(val | 0)),
Long_fromNumber = val => BigInt.asIntN(64, BigInt(val >= 0 ? Math.floor(val) : Math.ceil(val))),
Long_toNumber = val => Number(val),
Long_hi = val => Number(BigInt.asIntN(64, val >> BigInt(32))) | 0,
Long_lo = val => Number(BigInt.asIntN(32, val)) | 0,
Long_eq = (a, b) => a === b,
Long_ne = (a, b) => a !== b,
Long_gt = (a, b) => a > b,
Long_ge = (a, b) => a >= b,
Long_lt = (a, b) => a < b,
Long_le = (a, b) => a <= b;
let Long_add = (a, b) => BigInt.asIntN(64, a + b),
Long_neg = a => BigInt.asIntN(64,  -a),
Long_ucompare = (a, b) => {
    a = BigInt.asUintN(64, a);
    b = BigInt.asUintN(64, b);
    return a < b ?  -1 : a > b ? 1 : 0;
},
Long_mul = (a, b) => BigInt.asIntN(64, a * b),
Long_div = (a, b) => BigInt.asIntN(64, a / b),
Long_udiv = (a, b) => BigInt.asIntN(64, BigInt.asUintN(64, a) / BigInt.asUintN(64, b)),
Long_urem = (a, b) => BigInt.asIntN(64, BigInt.asUintN(64, a) % BigInt.asUintN(64, b)),
Long_and = (a, b) => BigInt.asIntN(64, a & b),
Long_or = (a, b) => BigInt.asIntN(64, a | b),
Long_xor = (a, b) => BigInt.asIntN(64, a ^ b),
Long_shl = (a, b) => BigInt.asIntN(64, a << BigInt(b & 63)),
Long_shr = (a, b) => BigInt.asIntN(64, a >> BigInt(b & 63)),
Long_shru = (a, b) => BigInt.asIntN(64, BigInt.asUintN(64, a) >> BigInt(b & 63)),
$rt_createArray = (cls, sz) => {
    let data = new Array(sz);
    data.fill(null);
    return new ($rt_arraycls(cls))(data);
},
$rt_wrapArray = (cls, data) => new ($rt_arraycls(cls))(data),
$rt_createUnfilledArray = (cls, sz) => new ($rt_arraycls(cls))(new Array(sz)),
$rt_createCharArray = sz => new $rt_charArrayCls(new Uint16Array(sz)),
$rt_createByteArray = sz => new $rt_byteArrayCls(new Int8Array(sz)),
$rt_createShortArray = sz => new $rt_shortArrayCls(new Int16Array(sz)),
$rt_createIntArray = sz => new $rt_intArrayCls(new Int32Array(sz)),
$rt_createIntArrayFromData = data => {
    let buffer = new Int32Array(data.length);
    buffer.set(data);
    return new $rt_intArrayCls(buffer);
},
$rt_createBooleanArray = sz => new $rt_booleanArrayCls(new Int8Array(sz)),
$rt_createFloatArray = sz => new $rt_floatArrayCls(new Float32Array(sz)),
$rt_createDoubleArray = sz => new $rt_doubleArrayCls(new Float64Array(sz)),
$rt_createDoubleArrayFromData = data => {
    let buffer = new Float64Array(data.length);
    buffer.set(data);
    return new $rt_doubleArrayCls(buffer);
},
$rt_arraycls = cls => {
    let result = cls[$rt_meta].arrayType;
    if (result === null) {
        function JavaArray(data) {
            ($rt_objcls()).call(this);
            this.data = data;
        }
        JavaArray.prototype = Object.create(($rt_objcls()).prototype);
        JavaArray.prototype.type = cls;
        JavaArray.prototype.constructor = JavaArray;
        JavaArray.prototype.toString = function() {
            let str = "[";
            for (let i = 0;i < this.data.length;++i) {
                if (i > 0) {
                    str += ", ";
                }
                str += this.data[i].toString();
            }
            str += "]";
            return str;
        };
        JavaArray.prototype.$clone0 = function() {
            let dataCopy;
            if ('slice' in this.data) {
                dataCopy = this.data.slice();
            } else {
                dataCopy = new this.data.constructor(this.data.length);
                for (let i = 0;i < dataCopy.length;++i) {
                    dataCopy[i] = this.data[i];
                }
            }
            return new ($rt_arraycls(this.type))(dataCopy);
        };
        let name = "[" + cls[$rt_meta].binaryName;
        JavaArray[$rt_meta] = $rt_newClassMetadata({ name : name, binaryName : name, parent : $rt_objcls(), itemType : cls });
        result = JavaArray;
        cls[$rt_meta].arrayType = JavaArray;
    }
    return result;
},
$rt_createMultiArray = (cls, dimensions) => {
    let first = 0;
    for (let i = dimensions.length - 1;i >= 0;i = i - 1 | 0) {
        if (dimensions[i] === 0) {
            first = i;
            break;
        }
    }
    if (first > 0) {
        for (let i = 0;i < first;i = i + 1 | 0) {
            cls = $rt_arraycls(cls);
        }
        if (first === dimensions.length - 1) {
            return $rt_createArray(cls, dimensions[first]);
        }
    }
    let arrays = new Array($rt_primitiveArrayCount(dimensions, first));
    let firstDim = dimensions[first] | 0;
    for (let i = 0;i < arrays.length;i = i + 1 | 0) {
        arrays[i] = $rt_createArray(cls, firstDim);
    }
    return $rt_createMultiArrayImpl(cls, arrays, dimensions, first, 0);
},
$rt_createFloatMultiArray = dimensions => {
    let arrays = new Array($rt_primitiveArrayCount(dimensions, 0));
    if (arrays.length === 0) {
        return $rt_createMultiArray($rt_floatcls, dimensions);
    }
    let firstDim = dimensions[0] | 0;
    for (let i = 0;i < arrays.length;i = i + 1 | 0) {
        arrays[i] = $rt_createFloatArray(firstDim);
    }
    return $rt_createMultiArrayImpl($rt_floatcls, arrays, dimensions, 0);
},
$rt_primitiveArrayCount = (dimensions, start) => {
    let val = dimensions[start + 1] | 0;
    for (let i = start + 2;i < dimensions.length;i = i + 1 | 0) {
        val = val * (dimensions[i] | 0) | 0;
        if (val === 0) {
            break;
        }
    }
    return val;
},
$rt_createMultiArrayImpl = (cls, arrays, dimensions, start) => {
    let limit = arrays.length;
    for (let i = start + 1 | 0;i < dimensions.length;i = i + 1 | 0) {
        cls = $rt_arraycls(cls);
        let dim = dimensions[i];
        let index = 0;
        let packedIndex = 0;
        while (index < limit) {
            let arr = $rt_createUnfilledArray(cls, dim);
            for (let j = 0;j < dim;j = j + 1 | 0) {
                arr.data[j] = arrays[index];
                index = index + 1 | 0;
            }
            arrays[packedIndex] = arr;
            packedIndex = packedIndex + 1 | 0;
        }
        limit = packedIndex;
    }
    return arrays[0];
};
function $rt_arrayLength(array) {
    return array.data.length;
}
let $rt_stringPool_instance,
$rt_stringPool = strings => {
    $rt_stringClassInit();
    $rt_stringPool_instance = new Array(strings.length);
    for (let i = 0;i < strings.length;++i) {
        $rt_stringPool_instance[i] = $rt_intern($rt_str(strings[i]));
    }
},
$rt_s = index => $rt_stringPool_instance[index],
$rt_charArrayToString = (array, offset, count) => {
    let result = "";
    let limit = offset + count;
    for (let i = offset;i < limit;i = i + 1024 | 0) {
        let next = Math.min(limit, i + 1024 | 0);
        result += String.fromCharCode.apply(null, array.subarray(i, next));
    }
    return result;
},
$rt_fullArrayToString = array => $rt_charArrayToString(array, 0, array.length),
$rt_str = str => str === null ? null : jl_String__init_(str),
$rt_ustr = str => str === null ? null : str.$nativeString,
$rt_stringClassInit = () => jl_String_$callClinit(),
$rt_intern;
{
    $rt_intern = str => str;
}
let $rt_isInstance = (obj, cls) => obj instanceof $rt_objcls() && !!obj.constructor[$rt_meta] && $rt_isAssignable(obj.constructor, cls),
$rt_isAssignable = (from, to) => {
    if (from === to) {
        return true;
    }
    let map = from[$rt_meta].assignableCache;
    if (map === null) {
        map = new Map();
        from[$rt_meta].assignableCache = map;
    }
    let cachedResult = map.get(to);
    if (typeof cachedResult !== 'undefined') {
        return cachedResult;
    }
    if (to[$rt_meta].itemType !== null) {
        let result = from[$rt_meta].itemType !== null && $rt_isAssignable(from[$rt_meta].itemType, to[$rt_meta].itemType);
        map.set(to, result);
        return result;
    }
    let parent = from[$rt_meta].parent;
    if (parent !== null && parent !== from) {
        if ($rt_isAssignable(parent, to)) {
            map.set(to, true);
            return true;
        }
    }
    let superinterfaces = from[$rt_meta].superinterfaces;
    for (let i = 0;i < superinterfaces.length;i = i + 1 | 0) {
        if ($rt_isAssignable(superinterfaces[i], to)) {
            map.set(to, true);
            return true;
        }
    }
    map.set(to, false);
    return false;
},
$rt_throw = ex => {
    throw $rt_exception(ex);
},
$rt_javaExceptionProp = Symbol("javaException"),
$rt_exception = ex => {
    if (!ex.$jsException) {
        $rt_fillNativeException(ex);
    }
    return ex.$jsException;
},
$rt_fillNativeException = ex => {
    let javaCause = $rt_throwableCause(ex);
    let jsCause = javaCause !== null ? javaCause.$jsException : void 0;
    let cause = typeof jsCause === "object" ? { cause : jsCause } : void 0;
    let err = new JavaError("Java exception thrown", cause);
    if (typeof Error.captureStackTrace === "function") {
        Error.captureStackTrace(err);
    }
    err[$rt_javaExceptionProp] = ex;
    ex.$jsException = err;
    $rt_fillStack(err, ex);
},
$rt_fillStack = (err, ex) => {
    if (typeof $rt_decodeStack === "function" && err.stack) {
        let stack = $rt_decodeStack(err.stack);
        let javaStack = $rt_createArray($rt_stecls(), stack.length);
        let elem;
        let noStack = false;
        for (let i = 0;i < stack.length;++i) {
            let element = stack[i];
            elem = $rt_createStackElement($rt_str(element.className), $rt_str(element.methodName), $rt_str(element.fileName), element.lineNumber);
            if (elem == null) {
                noStack = true;
                break;
            }
            javaStack.data[i] = elem;
        }
        if (!noStack) {
            $rt_setStack(ex, javaStack);
        }
    }
},
JavaError;
if (typeof Reflect === 'object') {
    let defaultMessage = Symbol("defaultMessage");
    JavaError = function JavaError(message, cause) {
        let self = Reflect.construct(Error, [void 0, cause], JavaError);
        Object.setPrototypeOf(self, JavaError.prototype);
        self[defaultMessage] = message;
        return self;
    }
    ;
    JavaError.prototype = Object.create(Error.prototype, { constructor : { configurable : true, writable : true, value : JavaError }, message : { get() {
        try {
            let javaException = this[$rt_javaExceptionProp];
            if (typeof javaException === 'object') {
                let javaMessage = $rt_throwableMessage(javaException);
                if (typeof javaMessage === "object") {
                    return javaMessage !== null ? javaMessage.toString() : null;
                }
            }
            return this[defaultMessage];
        } catch (e){
            return "Exception occurred trying to extract Java exception message: " + e;
        }
    } } });
} else {
    JavaError = Error;
}
let $rt_javaException = e => e instanceof Error && typeof e[$rt_javaExceptionProp] === 'object' ? e[$rt_javaExceptionProp] : null,
$rt_wrapException = err => {
    let ex = err[$rt_javaExceptionProp];
    if (!ex) {
        ex = $rt_createException($rt_str("(JavaScript) " + err.toString()));
        err[$rt_javaExceptionProp] = ex;
        ex.$jsException = err;
        $rt_fillStack(err, ex);
    }
    return ex;
},
$rt_createException = message => jl_RuntimeException__init_0(message),
$rt_throwableMessage = t => jl_Throwable_getMessage(t),
$rt_throwableCause = t => jl_Throwable_getCause(t),
$rt_stecls = () => $rt_objcls(),
$rt_createStackElement = (className, methodName, fileName, lineNumber) => {
    {
        return null;
    }
},
$rt_setStack = (e, stack) => {
},
$rt_createOutputFunction = outputFunction => {
    let buffer = "";
    return msg => {
        let index = 0;
        while (true) {
            let next = msg.indexOf('\n', index);
            if (next < 0) {
                break;
            }
            outputFunction(buffer + msg.substring(index, next));
            buffer = "";
            index = next + 1;
        }
        buffer += msg.substring(index);
    };
},
$rt_putStdout = typeof $rt_putStdoutCustom === "function" ? $rt_putStdoutCustom : typeof console === "object" ? $rt_createOutputFunction(msg => console.info(msg)) : () => {
},
$rt_packageData = null,
$rt_packages = data => {
    let i = 0;
    let packages = new Array(data.length);
    for (let j = 0;j < data.length;++j) {
        let prefixIndex = data[i++];
        let prefix = prefixIndex >= 0 ? packages[prefixIndex] : "";
        packages[j] = prefix + data[i++] + ".";
    }
    $rt_packageData = packages;
},
$rt_allClasses = [],
$rt_metadata = data => {
    let packages = $rt_packageData;
    let i = 0;
    while (i < data.length) {
        let cls = data[i++];
        $rt_allClasses.push(cls);
        let m = $rt_newClassMetadata();
        cls[$rt_meta] = m;
        let className = data[i++];
        m.name = className !== 0 ? className : null;
        if (m.name !== null) {
            let packageIndex = data[i++];
            if (packageIndex >= 0) {
                m.name = packages[packageIndex] + m.name;
            }
        }
        m.binaryName = "L" + m.name + ";";
        let superclass = data[i++];
        m.parent = superclass !== 0 ? superclass : null;
        m.superinterfaces = data[i++];
        if (m.parent) {
            cls.prototype = Object.create(m.parent.prototype);
        } else {
            cls.prototype = {  };
        }
        cls.prototype.constructor = cls;
        m.modifiers = data[i++];
        m.primitiveKind = 0;
        let innerClassInfo = data[i++];
        if (innerClassInfo !== 0) {
            let enclosingClass = innerClassInfo[0];
            m.enclosingClass = enclosingClass !== 0 ? enclosingClass : null;
            let declaringClass = innerClassInfo[1];
            m.declaringClass = declaringClass !== 0 ? declaringClass : null;
            let simpleName = innerClassInfo[2];
            m.simpleName = simpleName !== 0 ? simpleName : null;
        }
        let clinit = data[i++];
        m.clinit = clinit !== 0 ? () => {
            m.clinit = () => {
            };
            clinit();
        } : () => {
        };
        let virtualMethods = data[i++];
        if (virtualMethods !== 0) {
            for (let j = 0;j < virtualMethods.length;j += 2) {
                let name = virtualMethods[j];
                let func = virtualMethods[j + 1];
                if (typeof name === 'string') {
                    name = [name];
                }
                for (let k = 0;k < name.length;++k) {
                    cls.prototype[name[k]] = func;
                }
            }
        }
    }
};
function TeaVMThread(runner) {
    this.status = 3;
    this.stack = [];
    this.suspendCallback = null;
    this.runner = runner;
    this.attribute = null;
    this.completeCallback = null;
}
TeaVMThread.prototype.push = function() {
    for (let i = 0;i < arguments.length;++i) {
        this.stack.push(arguments[i]);
    }
    return this;
};
TeaVMThread.prototype.s = TeaVMThread.prototype.push;
TeaVMThread.prototype.pop = function() {
    return this.stack.pop();
};
TeaVMThread.prototype.l = TeaVMThread.prototype.pop;
TeaVMThread.prototype.isResuming = function() {
    return this.status === 2;
};
TeaVMThread.prototype.isSuspending = function() {
    return this.status === 1;
};
TeaVMThread.prototype.suspend = function(callback) {
    this.suspendCallback = callback;
    this.status = 1;
};
TeaVMThread.prototype.start = function(callback) {
    if (this.status !== 3) {
        throw new Error("Thread already started");
    }
    if ($rt_currentNativeThread !== null) {
        throw new Error("Another thread is running");
    }
    this.status = 0;
    this.completeCallback = callback ? callback : result => {
        if (result instanceof Error) {
            throw result;
        }
    };
    this.run();
};
TeaVMThread.prototype.resume = function() {
    if ($rt_currentNativeThread !== null) {
        throw new Error("Another thread is running");
    }
    this.status = 2;
    this.run();
};
TeaVMThread.prototype.run = function() {
    $rt_currentNativeThread = this;
    let result;
    try {
        result = this.runner();
    } catch (e){
        result = e;
    } finally {
        $rt_currentNativeThread = null;
    }
    if (this.suspendCallback !== null) {
        let self = this;
        let callback = this.suspendCallback;
        this.suspendCallback = null;
        callback(() => self.resume());
    } else if (this.status === 0) {
        this.completeCallback(result);
    }
};
let $rt_suspending = () => {
    let thread = $rt_nativeThread();
    return thread != null && thread.isSuspending();
},
$rt_resuming = () => {
    let thread = $rt_nativeThread();
    return thread != null && thread.isResuming();
},
$rt_requireNativeThread = () => {
    let nativeThread = $rt_nativeThread();
    if (nativeThread === null) {
        throw new Error("Suspension point reached from non-threading context " + "(perhaps, from native JS method). See https://teavm.org/docs/runtime/coroutines.html " + "('Interaction with JavaScript' section)");
    }
    return nativeThread;
},
$rt_startThread = (runner, callback) => (new TeaVMThread(runner)).start(callback),
$rt_currentNativeThread = null,
$rt_nativeThread = () => $rt_currentNativeThread,
$rt_invalidPointer = () => {
    throw new Error("Invalid recorded state");
};
function jl_Object() {
    this.$monitor = null;
    this.$id$ = 0;
}
let jl_Object_monitorEnterSync = $o => {
    let var$2, var$3;
    if (jl_Thread_currentThread() === null)
        return;
    if ($o.$monitor === null)
        jl_Object_createMonitor($o);
    var$2 = $o.$monitor;
    var$3 = var$2.$owner;
    if (var$3 === null)
        var$2.$owner = jl_Thread_currentThread();
    else if (var$3 !== jl_Thread_currentThread()) {
        var$2 = new jl_IllegalStateException;
        jl_RuntimeException__init_(var$2, $rt_s(0));
        $rt_throw(var$2);
    }
    $o = $o.$monitor;
    $o.$count = $o.$count + 1 | 0;
},
jl_Object_monitorExitSync = $o => {
    let var$2, var$3;
    if (jl_Thread_currentThread() === null)
        return;
    if (!jl_Object_isEmptyMonitor($o) && $o.$monitor.$owner === jl_Thread_currentThread()) {
        var$2 = $o.$monitor;
        var$3 = var$2.$count - 1 | 0;
        var$2.$count = var$3;
        if (!var$3)
            var$2.$owner = null;
        jl_Object_isEmptyMonitor($o);
        return;
    }
    $o = new jl_IllegalMonitorStateException;
    jl_Exception__init_($o);
    $rt_throw($o);
},
jl_Object_monitorEnter = $o => {
    let var$2, var$3, $ptr, $tmp;
    $ptr = 0;
    if ($rt_resuming()) {
        let $thread = $rt_nativeThread();
        $ptr = $thread.pop();var$3 = $thread.pop();var$2 = $thread.pop();$o = $thread.pop();
    }
    main: while (true) { switch ($ptr) {
    case 0:
        var$2 = 1;
        if ($o.$monitor === null)
            jl_Object_createMonitor($o);
        var$3 = $o.$monitor;
        if (var$3.$owner === null)
            var$3.$owner = jl_Thread_currentThread();
        if ($o.$monitor.$owner === jl_Thread_currentThread()) {
            $o = $o.$monitor;
            $o.$count = $o.$count + var$2 | 0;
            return;
        }
        $ptr = 1;
    case 1:
        jl_Object_monitorEnterWait$_asyncCall_$($o, var$2);
        if ($rt_suspending()) {
            break main;
        }
        return;
    default: $rt_invalidPointer();
    }}
    $rt_nativeThread().push($o, var$2, var$3, $ptr);
},
jl_Object_createMonitor = $o => {
    let var$2;
    var$2 = new jl_Object$Monitor;
    var$2.$owner = jl_Thread_currentThread();
    $o.$monitor = var$2;
},
jl_Object_monitorEnterWait = ($o, $count, $callback) => {
    let $thread_0, $monitor, var$6, var$7, var$8, var$9, var$10, var$11, var$12;
    $thread_0 = jl_Thread_currentThread();
    $monitor = $o.$monitor;
    if ($monitor === null) {
        jl_Object_createMonitor($o);
        jl_Thread_setCurrentThread($thread_0);
        $o = $o.$monitor;
        $o.$count = $o.$count + $count | 0;
        $o = null;
        otpp_AsyncCallbackWrapper_complete($callback, $o);
        return;
    }
    if ($monitor.$owner === null) {
        $monitor.$owner = $thread_0;
        jl_Thread_setCurrentThread($thread_0);
        $o = $o.$monitor;
        $o.$count = $o.$count + $count | 0;
        $o = null;
        otpp_AsyncCallbackWrapper_complete($callback, $o);
        return;
    }
    if ($monitor.$enteringThreads === null) {
        var$6 = new ju_ArrayDeque;
        var$6.$array0 = $rt_createArray(jl_Object, 9);
        $monitor.$enteringThreads = var$6;
    }
    $monitor = $monitor.$enteringThreads;
    var$6 = new jl_Object$monitorEnterWait$lambda$_6_0;
    var$6.$_01 = $thread_0;
    var$6.$_10 = $o;
    var$6.$_20 = $count;
    var$6.$_3 = $callback;
    $o = $monitor;
    ju_Objects_requireNonNull(var$6);
    $count = $o.$tail0;
    var$7 = $o.$head0;
    $count = ($count >= var$7 ? $count - var$7 | 0 : ($o.$array0.data.length - var$7 | 0) + $count | 0) + 1 | 0;
    var$7 = $o.$array0.data.length;
    if ($count >= var$7) {
        $count = jl_Math_max0(var$7 * 2 | 0, (($count * 3 | 0) / 2 | 0) + 1 | 0);
        if ($count < 1)
            $count = 2147483647;
        var$8 = $rt_createArray(jl_Object, $count);
        $count = 0;
        var$7 = $o.$head0;
        var$9 = $o.$tail0;
        if (var$7 <= var$9) {
            var$10 = var$8.data;
            while (var$7 < var$9) {
                var$11 = $count + 1 | 0;
                var$10[$count] = $o.$array0.data[var$7];
                var$7 = var$7 + 1 | 0;
                $count = var$11;
            }
        } else {
            var$10 = var$8.data;
            while (true) {
                var$12 = $o.$array0.data;
                if (var$7 >= var$12.length)
                    break;
                var$11 = $count + 1 | 0;
                var$10[$count] = var$12[var$7];
                var$7 = var$7 + 1 | 0;
                $count = var$11;
            }
            var$7 = 0;
            while (var$7 < var$9) {
                var$11 = $count + 1 | 0;
                var$10[$count] = var$12[var$7];
                var$7 = var$7 + 1 | 0;
                $count = var$11;
            }
        }
        $o.$head0 = 0;
        $o.$tail0 = $count;
        $o.$array0 = var$8;
    }
    var$8 = $o.$array0.data;
    $count = $o.$tail0;
    var$8[$count] = var$6;
    $o.$tail0 = ju_ArrayDeque_modInc($count, var$8.length);
    $o.$version = $o.$version + 1 | 0;
},
jl_Object_monitorExit = $o => {
    let var$2, var$3;
    if (!jl_Object_isEmptyMonitor($o) && $o.$monitor.$owner === jl_Thread_currentThread()) {
        var$2 = $o.$monitor;
        var$3 = var$2.$count - 1 | 0;
        var$2.$count = var$3;
        if (var$3 <= 0) {
            var$2.$owner = null;
            var$2 = var$2.$enteringThreads;
            if (var$2 !== null && !ju_ArrayDeque_isEmpty(var$2)) {
                var$2 = new jl_Object$monitorExit$lambda$_8_1;
                var$2.$_0 = $o;
                otp_Platform_schedule(var$2, 0);
            } else
                jl_Object_isEmptyMonitor($o);
        }
        return;
    }
    $o = new jl_IllegalMonitorStateException;
    jl_Exception__init_($o);
    $rt_throw($o);
},
jl_Object_isEmptyMonitor = $this => {
    let $monitor, var$2;
    $monitor = $this.$monitor;
    if ($monitor === null)
        return 1;
    a: {
        if ($monitor.$owner === null) {
            var$2 = $monitor.$enteringThreads;
            if (!(var$2 !== null && !ju_ArrayDeque_isEmpty(var$2))) {
                $monitor = $monitor.$notifyListeners;
                if ($monitor === null)
                    break a;
                if ($monitor.$isEmpty())
                    break a;
            }
        }
        return 0;
    }
    $this.$monitor = null;
    return 1;
},
jl_Object__init_ = $this => {
    return;
},
jl_Object__init_0 = () => {
    let var_0 = new jl_Object();
    jl_Object__init_(var_0);
    return var_0;
},
jl_Object_getClass = $this => {
    return $rt_cls(jl_Object_getClassInfo($this));
},
jl_Object_getClassInfo = var$0 => {
    return var$0.constructor;
},
jl_Object_equals = (var$0, $other) => {
    return var$0 !== $other ? 0 : 1;
},
jl_Object_toString = $this => {
    let var$1, var$2, var$3, var$4, var$5, var$6, var$7, var$8, var$9, var$10;
    var$1 = jl_Class_getName(jl_Object_getClass($this));
    var$2 = $this;
    if (!var$2.$id$)
        var$2.$id$ = $rt_nextId();
    var$3 = $this.$id$;
    jl_Integer_$callClinit();
    if (!var$3)
        var$4 = $rt_s(1);
    else {
        var$5 = (((32 - jl_Integer_numberOfLeadingZeros(var$3) | 0) + 4 | 0) - 1 | 0) / 4 | 0;
        var$6 = $rt_createCharArray(var$5);
        var$7 = var$6.data;
        var$8 = (var$5 - 1 | 0) * 4 | 0;
        var$9 = 0;
        while (var$8 >= 0) {
            var$10 = var$9 + 1 | 0;
            var$7[var$9] = jl_Character_forDigit((var$3 >>> var$8 | 0) & 15, 16);
            var$8 = var$8 - 4 | 0;
            var$9 = var$10;
        }
        var$4 = jl_String__init_1(var$6);
    }
    var$2 = jl_StringBuilder__init_();
    jl_StringBuilder_append1(jl_StringBuilder_append2(jl_StringBuilder_append1(var$2, var$1), 64), var$4);
    return jl_AbstractStringBuilder_toString(var$2);
},
jl_Object_clone = $this => {
    let $cls, $result, var$3;
    $cls = (jl_Object_getClass($this)).$classInfo;
    if (!$rt_isInstance($this, jl_Cloneable) && $cls[$rt_meta].itemType === null) {
        $cls = new jl_CloneNotSupportedException;
        jl_Exception__init_($cls);
        $rt_throw($cls);
    }
    $result = otp_Platform_clone($this);
    $cls = $result;
    var$3 = $rt_nextId();
    $cls.$id$ = var$3;
    return $result;
},
jl_Object_monitorEnterWait$_asyncCall_$ = (var$1, var$2) => {
    let thread = $rt_requireNativeThread();
    let javaThread = $rt_getThread();
    if (thread.isResuming()) {
        thread.status = 0;
        let result = thread.attribute;
        if (result instanceof Error) {
            throw result;
        }
        return result;
    }
    let callback = function() {
    };
    callback.$complete = val => {
        thread.attribute = val;
        $rt_setThread(javaThread);
        thread.resume();
    };
    callback.$error = e => {
        thread.attribute = $rt_exception(e);
        $rt_setThread(javaThread);
        thread.resume();
    };
    callback = otpp_AsyncCallbackWrapper_create(callback);
    thread.suspend(() => {
        try {
            jl_Object_monitorEnterWait(var$1, var$2, callback);
            ;
        } catch ($e){
            callback.$error($e);
        }
    });
    return null;
},
ji_Serializable = $rt_classWithoutFields(0),
jl_Comparable = $rt_classWithoutFields(0),
jl_CharSequence = $rt_classWithoutFields(0);
function jl_String() {
    jl_Object.call(this);
    this.$hashCode1 = 0;
}
let jl_String_EMPTY_CHARS = null,
jl_String_EMPTY = null,
jl_String_CASE_INSENSITIVE_ORDER = null,
jl_String_$callClinit = () => {
    jl_String_$callClinit = $rt_eraseClinit(jl_String);
    jl_String__clinit_();
},
jl_String__init_2 = $this => {
    jl_String_$callClinit();
    $this.$nativeString = "";
},
jl_String__init_0 = () => {
    let var_0 = new jl_String();
    jl_String__init_2(var_0);
    return var_0;
},
jl_String__init_3 = ($this, $characters) => {
    jl_String_$callClinit();
    $this.$nativeString = $rt_charArrayToString($characters.data, 0, $characters.data.length);
},
jl_String__init_1 = var_0 => {
    let var_1 = new jl_String();
    jl_String__init_3(var_1, var_0);
    return var_1;
},
jl_String__init_4 = (var$0, var$1) => {
    var$0.$nativeString = var$1;
},
jl_String__init_ = var_0 => {
    let var_1 = new jl_String();
    jl_String__init_4(var_1, var_0);
    return var_1;
},
jl_String_charAt = (var$0, var$1) => {
    let var$2;
    if (var$1 >= 0 && var$1 < var$0.$nativeString.length)
        return var$0.$nativeString.charCodeAt(var$1);
    var$2 = new jl_StringIndexOutOfBoundsException;
    jl_Exception__init_(var$2);
    $rt_throw(var$2);
},
jl_String_subSequence = ($this, $beginIndex, $endIndex) => {
    let var$3, var$4, var$5;
    var$3 = $this.$nativeString.length;
    var$4 = $rt_compare($beginIndex, $endIndex);
    if (!var$4)
        $this = jl_String_EMPTY;
    else if (!(!$beginIndex && $endIndex == var$3)) {
        if ($beginIndex >= 0 && var$4 <= 0 && $endIndex <= var$3)
            $this = jl_String__init_($this.$nativeString.substring($beginIndex, $endIndex));
        else {
            var$5 = new jl_StringIndexOutOfBoundsException;
            jl_Exception__init_(var$5);
            $rt_throw(var$5);
        }
    }
    return $this;
},
jl_String_contains = ($this, $s) => {
    let $i, $sz, $j;
    $i = $this.$nativeString.length;
    $s = $s;
    $sz = $i - $s.$nativeString.length | 0;
    $i = 0;
    while ($i <= $sz) {
        $j = 0;
        while (true) {
            if ($j >= $s.$nativeString.length)
                return 1;
            if (jl_String_charAt($this, $i + $j | 0) != jl_String_charAt($s, $j))
                break;
            $j = $j + 1 | 0;
        }
        $i = $i + 1 | 0;
    }
    return 0;
},
jl_String_toString = $this => {
    return $this;
},
jl_String_valueOf = $obj => {
    jl_String_$callClinit();
    return $obj === null ? $rt_s(2) : $obj;
},
jl_String_equals = ($this, $other) => {
    let $str;
    if ($this === $other)
        return 1;
    if (!($other instanceof jl_String))
        return 0;
    $str = $other;
    return $this.$nativeString !== $str.$nativeString ? 0 : 1;
},
jl_String_hashCode = $this => {
    let $i;
    a: {
        if (!$this.$hashCode1) {
            $i = 0;
            while (true) {
                if ($i >= $this.$nativeString.length)
                    break a;
                $this.$hashCode1 = (31 * $this.$hashCode1 | 0) + $this.$nativeString.charCodeAt($i) | 0;
                $i = $i + 1 | 0;
            }
        }
    }
    return $this.$hashCode1;
},
jl_String_join = ($delimiter, $elements) => {
    let var$3, $resultLength, $i, $chars, var$7, $index, $firstElement, $j, $element;
    jl_String_$callClinit();
    $elements = $elements.data;
    var$3 = $elements.length;
    if (!var$3)
        return jl_String_EMPTY;
    $resultLength = 0;
    $i = 0;
    while ($i < var$3) {
        $resultLength = $resultLength + $elements[$i].$nativeString.length | 0;
        $i = $i + 1 | 0;
    }
    $i = var$3 - 1 | 0;
    $delimiter = $delimiter;
    $chars = $rt_createCharArray($resultLength + $rt_imul($i, $delimiter.$nativeString.length) | 0);
    var$7 = $chars.data;
    $index = 0;
    $firstElement = $elements[0];
    $i = 0;
    $firstElement = $firstElement;
    while ($i < $firstElement.$nativeString.length) {
        $resultLength = $index + 1 | 0;
        var$7[$index] = jl_String_charAt($firstElement, $i);
        $i = $i + 1 | 0;
        $index = $resultLength;
    }
    $i = 1;
    while ($i < var$3) {
        $j = 0;
        while ($j < $delimiter.$nativeString.length) {
            $resultLength = $index + 1 | 0;
            var$7[$index] = jl_String_charAt($delimiter, $j);
            $j = $j + 1 | 0;
            $index = $resultLength;
        }
        $element = $elements[$i];
        $j = 0;
        $firstElement = $element;
        while ($j < $firstElement.$nativeString.length) {
            $resultLength = $index + 1 | 0;
            var$7[$index] = jl_String_charAt($firstElement, $j);
            $j = $j + 1 | 0;
            $index = $resultLength;
        }
        $i = $i + 1 | 0;
    }
    $delimiter = jl_String__init_0();
    $delimiter.$nativeString = $rt_fullArrayToString($chars.data);
    return $delimiter;
},
jl_String__clinit_ = () => {
    jl_String_EMPTY_CHARS = $rt_createCharArray(0);
    jl_String_EMPTY = jl_String__init_0();
    jl_String_CASE_INSENSITIVE_ORDER = new jl_String$_clinit_$lambda$_118_0;
},
jlr_AnnotatedElement = $rt_classWithoutFields(0),
jlr_GenericDeclaration = $rt_classWithoutFields(0),
jlr_Type = $rt_classWithoutFields(0);
function jl_Class() {
    let a = this; jl_Object.call(a);
    a.$flags = 0;
    a.$classInfo = null;
    a.$name0 = null;
}
let jl_Class_createClass = $classInfo => {
    let var$2;
    var$2 = new jl_Class;
    var$2.$classInfo = $classInfo;
    return var$2;
},
jl_Class_getName = $this => {
    let var$1, $metadataName, $result, $itemType, $itemName;
    var$1 = $this.$flags;
    if (!(var$1 & 1)) {
        $this.$flags = var$1 | 1;
        $metadataName = $this.$classInfo[$rt_meta].name;
        $result = $metadataName === null ? null : $rt_str($metadataName);
        if ($result === null) {
            $itemType = $this.$classInfo[$rt_meta].itemType;
            if ($itemType !== null) {
                $itemName = jl_Class_getName($rt_cls($itemType));
                if ($itemName !== null) {
                    if ($itemType[$rt_meta].itemType !== null) {
                        $metadataName = jl_StringBuilder__init_();
                        jl_StringBuilder_append1(jl_StringBuilder_append2($metadataName, 91), $itemName);
                        $result = jl_AbstractStringBuilder_toString($metadataName);
                    } else {
                        $metadataName = jl_StringBuilder__init_();
                        jl_StringBuilder_append2(jl_StringBuilder_append1(jl_StringBuilder_append1($metadataName, $rt_s(3)), $itemName), 59);
                        $result = jl_AbstractStringBuilder_toString($metadataName);
                    }
                }
            }
        }
        $this.$name0 = $result;
    }
    return $this.$name0;
},
jl_Class_getComponentType = $this => {
    let $itemTypeInfo;
    $itemTypeInfo = $this.$classInfo[$rt_meta].itemType;
    return $itemTypeInfo === null ? null : $rt_cls($itemTypeInfo);
},
jl_Number = $rt_classWithoutFields();
function jl_Integer() {
    jl_Number.call(this);
    this.$value0 = 0;
}
let jl_Integer_TYPE = null,
jl_Integer_integerCache = null,
jl_Integer_$callClinit = () => {
    jl_Integer_$callClinit = $rt_eraseClinit(jl_Integer);
    jl_Integer__clinit_();
},
jl_Integer__init_0 = ($this, $value) => {
    jl_Integer_$callClinit();
    $this.$value0 = $value;
},
jl_Integer__init_ = var_0 => {
    let var_1 = new jl_Integer();
    jl_Integer__init_0(var_1, var_0);
    return var_1;
},
jl_Integer_valueOf = $i => {
    let var$2, var$3;
    jl_Integer_$callClinit();
    if ($i >= (-128) && $i <= 127) {
        a: {
            if (jl_Integer_integerCache === null) {
                jl_Integer_integerCache = $rt_createArray(jl_Integer, 256);
                var$2 = 0;
                while (true) {
                    var$3 = jl_Integer_integerCache.data;
                    if (var$2 >= var$3.length)
                        break a;
                    var$3[var$2] = jl_Integer__init_(var$2 - 128 | 0);
                    var$2 = var$2 + 1 | 0;
                }
            }
        }
        return jl_Integer_integerCache.data[$i + 128 | 0];
    }
    return jl_Integer__init_($i);
},
jl_Integer_toString = $this => {
    let var$1;
    var$1 = $this.$value0;
    jl_Integer_$callClinit();
    return (jl_AbstractStringBuilder_append(jl_AbstractStringBuilder__init_0(20), var$1, 10)).$toString();
},
jl_Integer_hashCode = $this => {
    let var$1;
    var$1 = $this.$value0;
    jl_Integer_$callClinit();
    return var$1;
},
jl_Integer_equals = ($this, $other) => {
    if ($this === $other)
        return 1;
    return $other instanceof jl_Integer && $other.$value0 == $this.$value0 ? 1 : 0;
},
jl_Integer_numberOfLeadingZeros = $i => {
    let $n, var$3;
    jl_Integer_$callClinit();
    if (!$i)
        return 32;
    $n = 0;
    var$3 = $i >>> 16 | 0;
    if (var$3)
        $n = 16;
    else
        var$3 = $i;
    $i = var$3 >>> 8 | 0;
    if (!$i)
        $i = var$3;
    else
        $n = $n | 8;
    var$3 = $i >>> 4 | 0;
    if (!var$3)
        var$3 = $i;
    else
        $n = $n | 4;
    $i = var$3 >>> 2 | 0;
    if (!$i)
        $i = var$3;
    else
        $n = $n | 2;
    if ($i >>> 1 | 0)
        $n = $n | 1;
    return (32 - $n | 0) - 1 | 0;
},
jl_Integer__clinit_ = () => {
    jl_Integer_TYPE = $rt_cls($rt_intcls);
};
function jl_AbstractStringBuilder() {
    let a = this; jl_Object.call(a);
    a.$buffer = null;
    a.$length = 0;
}
let jl_AbstractStringBuilder__init_ = ($this, $capacity) => {
    $this.$buffer = $rt_createCharArray($capacity);
},
jl_AbstractStringBuilder__init_0 = var_0 => {
    let var_1 = new jl_AbstractStringBuilder();
    jl_AbstractStringBuilder__init_(var_1, var_0);
    return var_1;
},
jl_AbstractStringBuilder_append = ($this, $value, $radix) => {
    return jl_AbstractStringBuilder_insert($this, $this.$length, $value, $radix);
},
jl_AbstractStringBuilder_insert = ($this, $target, $value, $radix) => {
    let $positive, var$5, var$6, $pos, $sz, $posLimit, var$10;
    $positive = 1;
    if ($value < 0) {
        $positive = 0;
        $value =  -$value | 0;
    }
    a: {
        if ($rt_ucmp($value, $radix) < 0) {
            if ($positive)
                jl_AbstractStringBuilder_insertSpace($this, $target, $target + 1 | 0);
            else {
                jl_AbstractStringBuilder_insertSpace($this, $target, $target + 2 | 0);
                var$5 = $this.$buffer.data;
                var$6 = $target + 1 | 0;
                var$5[$target] = 45;
                $target = var$6;
            }
            $this.$buffer.data[$target] = jl_Character_forDigit($value, $radix);
        } else {
            $pos = 1;
            $sz = 1;
            $posLimit = $rt_udiv((-1), $radix);
            b: {
                while (true) {
                    var$10 = $rt_imul($pos, $radix);
                    if ($rt_ucmp(var$10, $value) > 0) {
                        var$10 = $pos;
                        break b;
                    }
                    $sz = $sz + 1 | 0;
                    if ($rt_ucmp(var$10, $posLimit) > 0)
                        break;
                    $pos = var$10;
                }
            }
            if (!$positive)
                $sz = $sz + 1 | 0;
            jl_AbstractStringBuilder_insertSpace($this, $target, $target + $sz | 0);
            if ($positive)
                $positive = $target;
            else {
                var$5 = $this.$buffer.data;
                $positive = $target + 1 | 0;
                var$5[$target] = 45;
            }
            while (true) {
                if (!var$10)
                    break a;
                var$5 = $this.$buffer.data;
                $target = $positive + 1 | 0;
                var$5[$positive] = jl_Character_forDigit($rt_udiv($value, var$10), $radix);
                $value = $rt_umod($value, var$10);
                var$10 = $rt_udiv(var$10, $radix);
                $positive = $target;
            }
        }
    }
    return $this;
},
jl_AbstractStringBuilder_ensureCapacity = ($this, $capacity) => {
    let var$2, $newLength, var$4, var$5, var$6;
    var$2 = $this.$buffer.data.length;
    if (var$2 >= $capacity)
        return;
    $newLength = var$2 >= 1073741823 ? 2147483647 : jl_Math_max0($capacity, jl_Math_max0(var$2 * 2 | 0, 5));
    var$4 = $this.$buffer.data;
    var$5 = $rt_createCharArray($newLength);
    var$6 = var$5.data;
    $capacity = jl_Math_min($newLength, var$4.length);
    var$2 = 0;
    while (var$2 < $capacity) {
        var$6[var$2] = var$4[var$2];
        var$2 = var$2 + 1 | 0;
    }
    $this.$buffer = var$5;
},
jl_AbstractStringBuilder_toString = $this => {
    let var$1, var$2, var$3, var$4, var$5;
    var$1 = new jl_String;
    var$2 = $this.$buffer;
    var$3 = var$2.data;
    var$4 = $this.$length;
    jl_String_$callClinit();
    var$5 = var$3.length;
    if (var$4 >= 0 && var$4 <= (var$5 - 0 | 0)) {
        var$1.$nativeString = $rt_charArrayToString(var$2.data, 0, var$4);
        return var$1;
    }
    var$1 = new jl_IndexOutOfBoundsException;
    jl_Exception__init_(var$1);
    $rt_throw(var$1);
},
jl_AbstractStringBuilder_insertSpace = ($this, $start, $end) => {
    let var$3, $sz, $i, var$6;
    var$3 = $this.$length;
    $sz = var$3 - $start | 0;
    $this.$ensureCapacity((var$3 + $end | 0) - $start | 0);
    $i = $sz - 1 | 0;
    while ($i >= 0) {
        var$6 = $this.$buffer.data;
        var$6[$end + $i | 0] = var$6[$start + $i | 0];
        $i = $i + (-1) | 0;
    }
    $this.$length = $this.$length + ($end - $start | 0) | 0;
},
jl_Appendable = $rt_classWithoutFields(0),
jl_StringBuilder = $rt_classWithoutFields(jl_AbstractStringBuilder),
jl_StringBuilder__init_0 = $this => {
    jl_AbstractStringBuilder__init_($this, 16);
},
jl_StringBuilder__init_ = () => {
    let var_0 = new jl_StringBuilder();
    jl_StringBuilder__init_0(var_0);
    return var_0;
},
jl_StringBuilder_append1 = ($this, $obj) => {
    let var$2, var$3;
    var$2 = $this.$length;
    var$3 = $this;
    $obj = $obj === null ? $rt_s(2) : $obj.$toString();
    jl_StringBuilder_insert(var$3, var$2, $obj);
    return $this;
},
jl_StringBuilder_append = ($this, $string) => {
    let var$2;
    var$2 = $this.$length;
    jl_StringBuilder_insert($this, var$2, $string);
    return $this;
},
jl_StringBuilder_append0 = ($this, $value) => {
    jl_AbstractStringBuilder_append($this, $value, 10);
    return $this;
},
jl_StringBuilder_append2 = ($this, $c) => {
    let var$2, var$3;
    var$2 = $this.$length;
    var$3 = $this;
    jl_AbstractStringBuilder_insertSpace(var$3, var$2, var$2 + 1 | 0);
    var$3.$buffer.data[var$2] = $c;
    return $this;
},
jl_StringBuilder_append3 = ($this, $b) => {
    let var$2, var$3, var$4;
    var$2 = $this.$length;
    var$3 = $this;
    var$4 = !$b ? $rt_s(4) : $rt_s(5);
    jl_StringBuilder_insert(var$3, var$2, var$4);
    return $this;
},
jl_StringBuilder_toString = $this => {
    return jl_AbstractStringBuilder_toString($this);
},
jl_StringBuilder_ensureCapacity = ($this, var$1) => {
    jl_AbstractStringBuilder_ensureCapacity($this, var$1);
},
jl_StringBuilder_insert = ($this, var$1, var$2) => {
    let var$3, var$4, var$5, var$6;
    if (var$1 >= 0 && var$1 <= $this.$length) {
        a: {
            if (var$2 === null)
                var$2 = $rt_s(2);
            else if (var$2.$nativeString.length ? 0 : 1)
                break a;
            var$3 = $this.$length + var$2.$nativeString.length | 0;
            jl_AbstractStringBuilder_ensureCapacity($this, var$3);
            var$4 = $this.$length - 1 | 0;
            while (var$4 >= var$1) {
                $this.$buffer.data[var$4 + var$2.$nativeString.length | 0] = $this.$buffer.data[var$4];
                var$4 = var$4 + (-1) | 0;
            }
            $this.$length = $this.$length + var$2.$nativeString.length | 0;
            var$3 = 0;
            while (var$3 < var$2.$nativeString.length) {
                var$5 = $this.$buffer.data;
                var$6 = var$1 + 1 | 0;
                var$5[var$1] = jl_String_charAt(var$2, var$3);
                var$3 = var$3 + 1 | 0;
                var$1 = var$6;
            }
        }
        return $this;
    }
    var$2 = new jl_StringIndexOutOfBoundsException;
    jl_Exception__init_(var$2);
    $rt_throw(var$2);
};
function jl_Throwable() {
    let a = this; jl_Object.call(a);
    a.$message = null;
    a.$cause = null;
    a.$suppressionEnabled = 0;
    a.$writableStackTrace = 0;
}
let jl_Throwable_fillInStackTrace = $this => {
    return $this;
},
jl_Throwable_initNativeException = $this => {
    $rt_fillNativeException($this);
},
jl_Throwable_getMessage = $this => {
    return $this.$message;
},
jl_Throwable_getCause = $this => {
    let var$1;
    var$1 = $this.$cause;
    if (var$1 === $this)
        var$1 = null;
    return var$1;
},
jl_Exception = $rt_classWithoutFields(jl_Throwable),
jl_Exception__init_ = $this => {
    jl_Throwable_initNativeException($this);
    $this.$suppressionEnabled = 1;
    $this.$writableStackTrace = 1;
},
jl_Exception__init_0 = () => {
    let var_0 = new jl_Exception();
    jl_Exception__init_(var_0);
    return var_0;
},
jl_RuntimeException = $rt_classWithoutFields(jl_Exception),
jl_RuntimeException__init_ = ($this, $message) => {
    jl_Throwable_initNativeException($this);
    $this.$suppressionEnabled = 1;
    $this.$writableStackTrace = 1;
    $this.$message = $message;
},
jl_RuntimeException__init_0 = var_0 => {
    let var_1 = new jl_RuntimeException();
    jl_RuntimeException__init_(var_1, var_0);
    return var_1;
},
otrr_ReflectionInfo = $rt_classWithoutFields(),
otrr_ClassInfo = $rt_classWithoutFields(otrr_ReflectionInfo),
otrr_ClassInfo_newArrayInstance = (var$0, var$1) => {
    switch (var$0.primitiveKind) {
        default: return $rt_createArray(var$0, var$1);
    }
},
otr_StringInfo = $rt_classWithoutFields(otrr_ReflectionInfo),
aw_Rwg2Exports = $rt_classWithoutFields(),
aw_Rwg2Exports_manager = null,
aw_Rwg2Exports_oreManager = null,
aw_Rwg2Exports_oreSeed = Long_ZERO,
aw_Rwg2Exports_generator = null,
aw_Rwg2Exports_initialized = 0,
aw_Rwg2Exports_seed = Long_ZERO,
aw_Rwg2Exports_optimized = 0,
aw_Rwg2Exports_caves = null,
aw_Rwg2Exports_biomeCache = null,
aw_Rwg2Exports_sparseScratch = null,
aw_Rwg2Exports_heightCache = null,
aw_Rwg2Exports_altarProbes = null,
aw_Rwg2Exports_$callClinit = () => {
    aw_Rwg2Exports_$callClinit = $rt_eraseClinit(aw_Rwg2Exports);
    aw_Rwg2Exports__clinit_();
},
aw_Rwg2Exports_configure = var$1 => {
    let var$2, var$3;
    aw_Rwg2Exports_$callClinit();
    if (!aw_Rwg2Exports_initialized) {
        rbb_BaseBiomes_load();
        rs_Support_init();
        aw_Rwg2Exports_initialized = 1;
    }
    aw_Rwg2Exports_seed = jl_Long_parseLong(var$1);
    aw_BlendCache_$callClinit();
    ju_Arrays_fill(aw_BlendCache_values, null);
    ju_LinkedHashMap_clear(aw_BlendCache_pages);
    aw_BlendCache_current = null;
    aw_BlendCache_paged = 0;
    aw_BlendWeights_$callClinit();
    ju_Arrays_fill(aw_BlendWeights_entries, null);
    aw_GpuBlendBatch_clear();
    aw_OceanCache_$callClinit();
    ju_Arrays_fill0(aw_OceanCache_valid, 0);
    ju_Arrays_fill(aw_OceanCache_biomes, null);
    ju_LinkedHashMap_clear(aw_Rwg2Exports_heightCache);
    ju_LinkedHashMap_clear(aw_Rwg2Exports_biomeCache);
    var$1 = rw_ChunkManagerRealistic__init_(aw_Rwg2Exports_seed, 1);
    aw_Rwg2Exports_manager = var$1;
    var$2 = new rw_ChunkGeneratorRealistic;
    var$3 = aw_Rwg2Exports_seed;
    rw_ChunkGeneratorRealistic__init_(var$2, null, var$1, var$3, 1, 0);
    aw_Rwg2Exports_generator = var$2;
    var$1 = new nmwg_MapGenCaves;
    var$1.$range = 8;
    var$1.$rand = cmhu_StdLCG__init_();
    var$1.$angelica$fastrand = cmhu_StdLCG__init_();
    aw_Rwg2Exports_caves = var$1;
},
aw_Rwg2Exports_finalChunk = ($cx, $cz) => {
    aw_Rwg2Exports_$callClinit();
    aw_BlendCache_setPaged(0);
    if (!aw_Rwg2Exports_optimized) {
        aw_Rwg2Exports_replay($cx, $cz, 0);
        return aw_Rwg2Exports_ids();
    }
    return (aw_Rwg2Exports_mapChunk($cx, $cz, 1, 0, 0)).$clone0();
},
aw_Rwg2Exports_mapChunk = ($cx, $cz, $stride, $offsetX, $z) => {
    let $dense, $cached, $key, $x, $result, var$11, $side, var$13, var$14, var$15, var$16, var$17, $index, var$19, var$20;
    aw_Rwg2Exports_$callClinit();
    $dense = jl_AbstractStringBuilder_toString(jl_StringBuilder_append(jl_StringBuilder_append0(jl_StringBuilder_append(jl_StringBuilder_append0(jl_StringBuilder__init_(), $cx), $rt_s(6)), $cz), $rt_s(7)));
    $cached = ju_LinkedHashMap_get(aw_Rwg2Exports_biomeCache, $dense);
    if ($cached !== null)
        return $cached;
    $key = jl_AbstractStringBuilder_toString(jl_StringBuilder_append0(jl_StringBuilder_append(jl_StringBuilder_append0(jl_StringBuilder_append(jl_StringBuilder_append0(jl_StringBuilder_append(jl_StringBuilder_append0(jl_StringBuilder_append(jl_StringBuilder_append0(jl_StringBuilder__init_(), $cx), $rt_s(6)), $cz), $rt_s(6)), $stride), $rt_s(6)), $offsetX), $rt_s(6)), $z));
    $cached = ju_LinkedHashMap_get(aw_Rwg2Exports_biomeCache, $key);
    if ($cached !== null)
        return $cached;
    $x = $rt_compare($stride, 1);
    $result = $x ? aw_Rwg2Exports_sparseScratch : $rt_createIntArray(256);
    a: {
        var$11 = aw_OceanCache_uniform(aw_Rwg2Exports_manager, $cx, $cz);
        if (var$11 === null)
            $side = 0;
        else {
            var$13 = $cx * 16 | 0;
            var$14 = $cz * 16 | 0;
            var$15 = $offsetX;
            b: {
                while (var$15 < 16) {
                    var$16 = $z;
                    while (var$16 < 16) {
                        var$17 = var$13 + var$15 | 0;
                        $index = var$14 + var$16 | 0;
                        if (rw_ChunkManagerRealistic_getContinentValue(aw_Rwg2Exports_manager, var$17, $index) >= 24.0)
                            break b;
                        if (Long_ne(rw_ChunkManagerRealistic_getVolcanoVicinityCoordinates(aw_Rwg2Exports_manager, var$17, $index), (-9223372036854775808n)))
                            break b;
                        $side = var$11.$biomeID;
                        if (rs_Support_lavaCaveMarkerBiome !== null) {
                            var$19 = rw_ChunkManagerRealistic_getLavaCaveCoordinates(aw_Rwg2Exports_manager, var$17, $index);
                            if (Long_ne(var$19, (-9223372036854775808n)) && rm_LavaCaveLandmark_isMarkerBiome(aw_Rwg2Exports_generator.$perlin0, ru_ContinentalNoise_unpackVolcanoX(var$19), ru_ContinentalNoise_unpackVolcanoY(var$19)))
                                $side = rs_Support_lavaCaveMarkerBiome.$biomeID;
                        }
                        $result.data[(var$16 * 16 | 0) + var$15 | 0] = $side;
                        var$16 = var$16 + $stride | 0;
                    }
                    var$15 = var$15 + $stride | 0;
                }
                $side = 1;
                break a;
            }
            $side = 0;
        }
    }
    if (!$side && !rw_ChunkGeneratorRealistic_mapBiomeIds(aw_Rwg2Exports_generator, aw_Rwg2Exports_manager, $cx * 16 | 0, $cz * 16 | 0, $result, $stride, $offsetX, $z)) {
        aw_Rwg2Exports_replay($cx, $cz, 0);
        $result = aw_Rwg2Exports_ids();
    } else if (!$x)
        $dense = $key;
    else {
        $side = 16 / $stride | 0;
        $result = $rt_createIntArray($rt_imul($side, $side));
        var$20 = $result.data;
        $index = 0;
        while ($z < 16) {
            $x = $offsetX;
            while ($x < 16) {
                $cx = $index + 1 | 0;
                var$20[$index] = aw_Rwg2Exports_sparseScratch.data[($z * 16 | 0) + $x | 0];
                $x = $x + $stride | 0;
                $index = $cx;
            }
            $z = $z + $stride | 0;
        }
        $dense = $key;
    }
    ju_LinkedHashMap_put(aw_Rwg2Exports_biomeCache, $dense, $result);
    return $result;
},
aw_Rwg2Exports_replay = ($cx, $cz, $requireBlocks) => {
    let $g, var$5, var$6, var$7, var$8, $k, var$10, var$11, var$12, var$13, var$14, var$15, var$16, var$17, var$18;
    aw_Rwg2Exports_$callClinit();
    $g = aw_Rwg2Exports_generator;
    var$5 = $g.$rand0;
    var$6 = Long_fromInt($cx);
    var$7 = Long_mul(var$6, (341873128712n));
    var$8 = Long_fromInt($cz);
    aw_JavaRandom_setSeed(var$5, Long_add(var$7, Long_mul(var$8, (132897987541n))));
    ju_Arrays_fill2($g.$chunkMetadata, 0);
    ju_Arrays_fill($g.$biomesForGeneration, null);
    if (aw_Rwg2Exports_optimized && !$requireBlocks) {
        a: {
            $k = $cx * 16 | 0;
            var$10 = $cz * 16 | 0;
            var$11 = aw_BlendCache_sample(aw_Rwg2Exports_manager, $k + 8 | 0, var$10 + 8 | 0);
            if (jl_Object_getClass(var$11) !== $rt_cls(rbro_RealisticBiomeOcean))
                $requireBlocks = 0;
            else {
                var$12 = (-72);
                b: while (true) {
                    if (var$12 > 88) {
                        var$13 = 0;
                        c: while (true) {
                            if (var$13 >= 16) {
                                ju_Arrays_fill(aw_Rwg2Exports_generator.$baseBiomesList, var$11.$baseBiome);
                                $requireBlocks = 1;
                                break a;
                            }
                            var$14 = 0;
                            while (var$14 < 16) {
                                var$5 = aw_Rwg2Exports_manager;
                                $requireBlocks = $k + var$13 | 0;
                                var$12 = var$10 + var$14 | 0;
                                if (rw_ChunkManagerRealistic_getContinentValue(var$5, $requireBlocks, var$12) >= 24.0)
                                    break c;
                                if (Long_ne(rw_ChunkManagerRealistic_getVolcanoVicinityCoordinates(aw_Rwg2Exports_manager, $requireBlocks, var$12), (-9223372036854775808n)))
                                    break c;
                                var$14 = var$14 + 1 | 0;
                            }
                            var$13 = var$13 + 1 | 0;
                        }
                        $requireBlocks = 0;
                        break a;
                    }
                    $requireBlocks = (-72);
                    while ($requireBlocks <= 88) {
                        var$5 = aw_BlendCache_sample(aw_Rwg2Exports_manager, $k + var$12 | 0, var$10 + $requireBlocks | 0);
                        if (jl_Object_getClass(var$5) !== $rt_cls(rbro_RealisticBiomeOcean))
                            break b;
                        if (var$5.$baseBiome !== var$11.$baseBiome)
                            break b;
                        $requireBlocks = $requireBlocks + 8 | 0;
                    }
                    var$12 = var$12 + 8 | 0;
                }
                $requireBlocks = 0;
            }
        }
        if ($requireBlocks) {
            if (rs_Support_lavaCaveMarkerBiome !== null)
                rw_ChunkGeneratorRealistic_markLavaCaveOpeningBiome($g, $cx, $cz, aw_Rwg2Exports_manager);
            return;
        }
    }
    var$5 = aw_Rwg2Exports_manager;
    var$15 = $g.$chunkBlocks;
    var$16 = $g.$biomesForGeneration;
    var$16 = rw_ChunkGeneratorRealistic_getNewNoise($g, var$5, $cx * 16 | 0, $cz * 16 | 0, var$16);
    $requireBlocks = 0;
    while ($requireBlocks < 16) {
        $k = 0;
        while ($k < 16) {
            var$17 = var$16.data;
            var$13 = ($k * 16 | 0) + $requireBlocks | 0;
            var$14 = var$17[var$13] | 0;
            var$10 = 0;
            var$12 = var$13 * 256 | 0;
            while (var$10 < 256) {
                var$13 = var$12 + var$10 | 0;
                if (var$10 <= var$14) {
                    var$17 = var$15.data;
                    nmi_Blocks_$callClinit();
                    var$17[var$13] = nmi_Blocks_stone;
                } else if (var$10 >= 63) {
                    var$17 = var$15.data;
                    nmi_Blocks_$callClinit();
                    var$17[var$13] = nmi_Blocks_air;
                } else {
                    var$17 = var$15.data;
                    nmi_Blocks_$callClinit();
                    var$17[var$13] = nmi_Blocks_water;
                }
                var$10 = var$10 + 1 | 0;
            }
            $k = $k + 1 | 0;
        }
        $requireBlocks = $requireBlocks + 1 | 0;
    }
    var$15 = $g.$chunkBlocks;
    var$16 = $g.$chunkMetadata;
    var$5 = new rw_ChunkGeneratorRealistic$carveMountainChainRivers$lambda$_21_0;
    var$5.$_02 = var$15;
    var$5.$_11 = var$16;
    rw_ChunkGeneratorRealistic_carveMountainChainRivers($g, $cx, $cz, var$5);
    $k = 0;
    while ($k < 256) {
        if ($g.$mapGenBiomes.data[$k] > 0.0) {
            rbr_RealisticBiomeBase_generateMapGen(rbr_RealisticBiomeBase_getBiome($k), $g.$chunkBlocks, $g.$chunkMetadata, jl_Long_valueOf(aw_Rwg2Exports_seed), $g.$worldObj, aw_Rwg2Exports_manager, $g.$mapRand, $cx, $cz, $g.$perlin0, $g.$cell0, $g.$testHeight);
            $g.$mapGenBiomes.data[$k] = 0.0;
        }
        $g.$baseBiomesList.data[$k] = $g.$biomesForGeneration.data[$k].$baseBiome;
        $k = $k + 1 | 0;
    }
    rw_ChunkGeneratorRealistic_replaceBlocksForBiome($g, $cx, $cz, $g.$chunkBlocks, $g.$chunkMetadata, $g.$biomesForGeneration, $g.$baseBiomesList, $g.$testHeight);
    if (rs_Support_lavaCaveMarkerBiome !== null)
        rw_ChunkGeneratorRealistic_markLavaCaveOpeningBiome($g, $cx, $cz, aw_Rwg2Exports_manager);
    var$5 = aw_Rwg2Exports_heightCache;
    var$18 = jl_Long_valueOf(Long_xor(Long_shl(var$6, 32), Long_and(var$8, (4294967295n))));
    var$15 = $g.$testHeight.$clone0();
    ju_LinkedHashMap_put(var$5, var$18, var$15);
},
aw_Rwg2Exports_underground = ($cx, $cz) => {
    aw_Rwg2Exports_$callClinit();
    aw_Rwg2Exports_replay($cx, $cz, 1);
    aw_Rwg2Exports_carveUnderground($cx, $cz);
},
aw_Rwg2Exports_carveUnderground = ($cx, $cz) => {
    let var$3, var$4, var$5, var$6, var$7, var$8, var$9, var$10, var$11, var$12, var$13, var$14, var$15;
    aw_Rwg2Exports_$callClinit();
    rc_SettingsConfig_$callClinit();
    if (rc_SettingsConfig_generateCaves) {
        var$3 = aw_Rwg2Exports_caves;
        var$4 = null;
        var$5 = aw_Rwg2Exports_generator;
        var$6 = var$5.$worldObj;
        var$7 = var$5.$chunkBlocks;
        nmwg_MapGenBase_generate(var$3, var$4, var$6, $cx, $cz, var$7);
    }
    var$3 = rs_Support_volcanoIsland;
    if (var$3 instanceof rbro_RealisticBiomeIslandVolcano) {
        var$3 = var$3;
        var$4 = aw_Rwg2Exports_generator;
        rbro_RealisticBiomeIslandVolcano_generateMagmaChamber(var$3, var$4.$chunkBlocks, var$4.$chunkMetadata, $cx, $cz, aw_Rwg2Exports_manager);
    }
    var$4 = aw_Rwg2Exports_generator;
    var$7 = var$4.$chunkBlocks;
    var$8 = var$4.$chunkMetadata;
    var$3 = aw_Rwg2Exports_manager;
    var$5 = var$4.$perlin0;
    var$4 = var$4.$cell0;
    var$9 = $rt_createDoubleArray(4);
    var$10 = 0;
    var$11 = $cx * 16 | 0;
    var$12 = $cz * 16 | 0;
    while (var$10 < 16) {
        var$13 = var$11 + var$10 | 0;
        var$14 = 0;
        while (var$14 < 16) {
            $cz = var$12 + var$14 | 0;
            if (Long_eq(rw_ChunkManagerRealistic_getVolcanoVicinityCoordinates(var$3, var$13, $cz), (-9223372036854775808n))) {
                var$15 = rw_ChunkManagerRealistic_getLavaCaveCoordinates(var$3, var$13, $cz);
                if (Long_ne(var$15, (-9223372036854775808n)))
                    rm_LavaCaveLandmark_carveColumn(var$7, var$8, var$10, var$14, var$13, $cz, ru_ContinentalNoise_unpackVolcanoX(var$15), ru_ContinentalNoise_unpackVolcanoY(var$15), var$5, var$4, var$9);
            }
            var$14 = var$14 + 1 | 0;
        }
        var$10 = var$10 + 1 | 0;
    }
},
aw_Rwg2Exports_surfaceBlock = ($x, $y, $z) => {
    let $block;
    aw_Rwg2Exports_$callClinit();
    if ($y >= 0 && $y <= 255) {
        $block = aw_Rwg2Exports_generator.$chunkBlocks.data[(((($x & 15) * 16 | 0) + ($z & 15) | 0) * 256 | 0) + $y | 0];
        if ($block === null) {
            nmi_Blocks_$callClinit();
            $block = nmi_Blocks_air;
        }
        return $block;
    }
    nmi_Blocks_$callClinit();
    return nmi_Blocks_air;
},
aw_Rwg2Exports_altarSurface = ($x, $z) => {
    let var$3, $base, $i, $checked, $cx, $cz, $top, $j, $xx, $zz, $y, var$14, $support;
    aw_Rwg2Exports_$callClinit();
    var$3 = $rt_createBooleanArray(aw_Rwg2Exports_altarProbes.data.length).data;
    $base = 255;
    $i = 0;
    a: {
        while (true) {
            $checked = aw_Rwg2Exports_altarProbes.data;
            if ($i >= $checked.length)
                break;
            if (!var$3[$i]) {
                $cx = ($x + $checked[$i].data[0] | 0) >> 4;
                $cz = ($z + $checked[$i].data[1] | 0) >> 4;
                aw_Rwg2Exports_replay($cx, $cz, 1);
                if (!$i) {
                    b: {
                        while (true) {
                            if ($base < 0)
                                break b;
                            $top = aw_Rwg2Exports_surfaceBlock($x, $base, $z);
                            nmi_Blocks_$callClinit();
                            if ($top !== nmi_Blocks_air && $top !== nmi_Blocks_snow_layer)
                                break;
                            $base = $base + (-1) | 0;
                        }
                    }
                    if ($base < 0)
                        return 2;
                }
                $j = $i;
                while (true) {
                    $checked = aw_Rwg2Exports_altarProbes.data;
                    if ($j >= $checked.length)
                        break;
                    $xx = $x + $checked[$j].data[0] | 0;
                    $zz = $z + $checked[$j].data[1] | 0;
                    if ($xx >> 4 == $cx && $zz >> 4 == $cz) {
                        var$3[$j] = 1;
                        $y = $base;
                        while (true) {
                            var$14 = $rt_compare($y, $base + 2 | 0);
                            if (var$14 > 0)
                                break;
                            $top = aw_Rwg2Exports_surfaceBlock($xx, $y, $zz);
                            nmi_Blocks_$callClinit();
                            if ($top === nmi_Blocks_air)
                                break;
                            $y = $y + 1 | 0;
                        }
                        if (var$14 <= 0) {
                            $support = aw_Rwg2Exports_surfaceBlock($xx, $y - 1 | 0, $zz);
                            nmi_Blocks_$callClinit();
                            if ($support === nmi_Blocks_snow_layer)
                                $support = aw_Rwg2Exports_surfaceBlock($xx, $y - 2 | 0, $zz);
                            if ($support === nmi_Blocks_water)
                                break a;
                            if ($support === nmi_Blocks_flowing_water)
                                break a;
                            if ($support === nmi_Blocks_air)
                                return 2;
                        }
                    }
                    $j = $j + 1 | 0;
                }
            }
            $i = $i + 1 | 0;
        }
        return 0;
    }
    return 1;
},
aw_Rwg2Exports_mask = ($cx, $cz) => {
    aw_Rwg2Exports_$callClinit();
    aw_Rwg2Exports_underground($cx, $cz);
    return aw_Rwg2Exports_currentDungeonMask();
},
aw_Rwg2Exports_dungeonMaterial = $block => {
    let var$2, var$3;
    aw_Rwg2Exports_$callClinit();
    a: {
        if ($block !== null) {
            nmi_Blocks_$callClinit();
            if ($block !== nmi_Blocks_air) {
                if (jl_String_contains($block.$name, $rt_s(8))) {
                    nmbm_Material_$callClinit();
                    var$2 = nmbm_Material_water;
                } else if (jl_String_contains($block.$name, $rt_s(9))) {
                    nmbm_Material_$callClinit();
                    var$2 = nmbm_Material_lava;
                } else if (jl_String_equals($block.$name, $rt_s(10))) {
                    nmbm_Material_$callClinit();
                    var$2 = nmbm_Material_air;
                } else if (!jl_String_equals($block.$name, $rt_s(11))) {
                    nmbm_Material_$callClinit();
                    var$2 = nmbm_Material_rock;
                } else {
                    nmbm_Material_$callClinit();
                    var$2 = nmbm_Material_snowLayer;
                }
                nmbm_Material_$callClinit();
                if (!(var$2 !== nmbm_Material_rock ? 0 : 1)) {
                    var$3 = 2;
                    break a;
                }
                var$3 = 0;
                break a;
            }
        }
        var$3 = 1;
    }
    return var$3 << 24 >> 24;
},
aw_Rwg2Exports_currentDungeonMask = () => {
    let $blocks, var$2, $result, var$4, $previous, $value, $i;
    aw_Rwg2Exports_$callClinit();
    $blocks = aw_Rwg2Exports_generator.$chunkBlocks.data;
    var$2 = $blocks.length;
    $result = $rt_createByteArray(var$2);
    var$4 = $result.data;
    $previous = null;
    $value = 1;
    $i = 0;
    while ($i < var$2) {
        if ($blocks[$i] !== $previous) {
            $previous = $blocks[$i];
            $value = aw_Rwg2Exports_dungeonMaterial($previous);
        }
        var$4[$i] = $value;
        $i = $i + 1 | 0;
    }
    return $result;
},
aw_Rwg2Exports_rawHeight = ($x, $z) => {
    let $cx, $cz, $key, var$6, var$7;
    aw_Rwg2Exports_$callClinit();
    $cx = jl_Math_floorDiv($x, 16);
    $cz = jl_Math_floorDiv($z, 16);
    $key = Long_xor(Long_shl(Long_fromInt($cx), 32), Long_and(Long_fromInt($cz), (4294967295n)));
    var$6 = aw_Rwg2Exports_heightCache;
    var$7 = jl_Long_valueOf($key);
    if (!ju_HashMap_containsKey(var$6, var$7))
        aw_Rwg2Exports_replay($cx, $cz, 1);
    var$6 = aw_Rwg2Exports_heightCache;
    var$7 = jl_Long_valueOf($key);
    return (ju_LinkedHashMap_get(var$6, var$7)).data[(($x & 15) * 16 | 0) + ($z & 15) | 0];
},
aw_Rwg2Exports_surfaces = ($cx, $cz) => {
    let $result, var$4, $z, $x, $offset, $y, $i, var$10, var$11, $b;
    aw_Rwg2Exports_$callClinit();
    aw_Rwg2Exports_underground($cx, $cz);
    $result = $rt_createIntArray(1024);
    var$4 = $result.data;
    $z = 0;
    while ($z < 16) {
        $x = 0;
        while ($x < 16) {
            $offset = (($x * 16 | 0) + $z | 0) * 256 | 0;
            $y = 63;
            $cz = ($z * 16 | 0) + $x | 0;
            $i = $cz * 4 | 0;
            while ($y < 255) {
                var$10 = aw_Rwg2Exports_generator.$chunkBlocks.data;
                $cx = ($offset + $y | 0) + 1 | 0;
                if (var$10[$cx] === null)
                    break;
                var$11 = var$10[$cx];
                nmi_Blocks_$callClinit();
                if (var$11 === nmi_Blocks_air)
                    break;
                $y = $y + 1 | 0;
            }
            var$11 = aw_Rwg2Exports_generator;
            $b = var$11.$chunkBlocks.data[$offset + $y | 0];
            if ($b === null) {
                nmi_Blocks_$callClinit();
                $b = nmi_Blocks_air;
            }
            var$4[$i] = $b.$id;
            var$4[$i + 1 | 0] = var$11.$baseBiomesList.data[$cz].$biomeID;
            var$4[$i + 2 | 0] = $y;
            var$4[$i + 3 | 0] = 0;
            $x = $x + 1 | 0;
        }
        $z = $z + 1 | 0;
    }
    return $result;
},
aw_Rwg2Exports_landmarkChunk = ($cx, $cz) => {
    aw_Rwg2Exports_$callClinit();
    return aw_Rwg2Exports_landmarkChunkParts($cx, $cz, 3);
},
aw_Rwg2Exports_landmarkChunkParts = ($cx, $cz, $parts) => {
    let $result, var$5, $center, $x, $z, $river, var$10, var$11, var$12, var$13, var$14, var$15, var$16, var$17, var$18, var$19, var$20, var$21, var$22, var$23;
    aw_Rwg2Exports_$callClinit();
    $result = $rt_createIntArray(6);
    var$5 = $result.data;
    var$5[0] = 0;
    var$5[1] = 0;
    var$5[2] = 0;
    var$5[3] = 0;
    var$5[4] = 0;
    var$5[5] = 0;
    $center = !($parts & 1) ? (-9223372036854775808n) : rw_ChunkManagerRealistic_getLavaCaveCenterCoordinates(aw_Rwg2Exports_manager, ($cx * 16 | 0) + 8 | 0, ($cz * 16 | 0) + 8 | 0);
    if (Long_ne($center, (-9223372036854775808n))) {
        $x = Long_hi($center);
        $z = Long_lo($center);
        if (jl_Math_floorDiv($x, 16) == $cx && jl_Math_floorDiv($z, 16) == $cz && Long_eq(rw_ChunkManagerRealistic_getVolcanoVicinityCoordinates(aw_Rwg2Exports_manager, $x, $z), (-9223372036854775808n))) {
            var$5[0] = 1;
            var$5[1] = $x;
            var$5[2] = $z;
        }
    }
    $river = !($parts & 2) ? null : aw_RiverLandmark_find(aw_Rwg2Exports_manager, $cx * 16 | 0, $cz * 16 | 0);
    if ($river !== null) {
        $river = $river.data;
        if (jl_Math_floorDiv($river[0], 16) == $cx && jl_Math_floorDiv($river[1], 16) == $cz) {
            a: {
                var$10 = aw_Rwg2Exports_manager;
                var$11 = aw_Rwg2Exports_generator;
                var$12 = aw_Rwg2Exports_seed;
                $parts = $river[0];
                $x = $river[1];
                var$13 = rs_RiverJunctionLandmark_pickCenterpiece(var$12, $parts, $x);
                rs_RiverJunctionLandmark$Centerpiece_$callClinit();
                if (var$13 !== rs_RiverJunctionLandmark$Centerpiece_NONE) {
                    b: {
                        c: {
                            $z = jl_Math_floorDiv($parts, 16);
                            var$14 = jl_Math_floorDiv($x, 16);
                            var$15 = jl_Math_floorMod($parts, 16);
                            var$16 = jl_Math_floorMod($x, 16);
                            rw_ChunkGeneratorRealistic_getNewNoise(var$11, var$11.$cmr, $z * 16 | 0, var$14 * 16 | 0, var$11.$biomesForGeneration);
                            var$17 = var$11.$testHeight.data[(var$15 * 16 | 0) + var$16 | 0] | 0;
                            var$18 = $rt_createBooleanArray(256);
                            var$19 = new rw_ChunkGeneratorRealistic$hasOpenJunctionWater$lambda$_8_0;
                            var$19.$_00 = var$15;
                            var$19.$_1 = var$16;
                            var$19.$_2 = var$18;
                            rw_ChunkGeneratorRealistic_carveMountainChainRivers(var$11, $z, var$14, var$19);
                            if (!(var$17 >= 62 && !var$18.data[62])) {
                                if (var$17 < 65)
                                    break c;
                                if (var$18.data[65])
                                    break c;
                            }
                            $cz = 0;
                            break b;
                        }
                        $cz = 1;
                    }
                    if ($cz) {
                        var$20 = rw_ChunkManagerRealistic_getRiverJunctionStrength(var$10, $parts, $x);
                        $z = jl_Math_floorDiv($parts, 16) * 16 | 0;
                        var$14 = jl_Math_floorDiv($x, 16) * 16 | 0;
                        var$15 = $z - 320 | 0;
                        var$16 = $z + 320 | 0;
                        var$17 = var$14 - 320 | 0;
                        var$21 = var$14 + 320 | 0;
                        d: {
                            while (var$15 <= var$16) {
                                $cz = var$17;
                                while ($cz <= var$21) {
                                    e: {
                                        if (!(var$15 == $z && $cz == var$14) && !(rw_ChunkManagerRealistic_getRiverJunctionStrength(var$10, var$15 + 8 | 0, $cz + 8 | 0) <= 0.0)) {
                                            var$22 = rs_RiverJunctionLandmark_findPeak(var$10, var$15, $cz);
                                            if (var$22 !== null) {
                                                var$22 = var$22.data;
                                                var$23 = rw_ChunkManagerRealistic_getRiverJunctionStrength(var$10, var$22[0], var$22[1]);
                                                if (!(var$23 < var$20)) {
                                                    if (var$23 === var$20) {
                                                        if (var$22[0] > $parts)
                                                            break e;
                                                        if (var$22[0] == $parts && var$22[1] > $x)
                                                            break e;
                                                    }
                                                    if (rs_RiverJunctionLandmark_pickCenterpiece(var$12, var$22[0], var$22[1]) !== rs_RiverJunctionLandmark$Centerpiece_NONE && rs_RiverJunctionLandmark_canHost(var$10, var$22[0], var$22[1])) {
                                                        $cz = 1;
                                                        break d;
                                                    }
                                                }
                                            }
                                        }
                                    }
                                    $cz = $cz + 16 | 0;
                                }
                                var$15 = var$15 + 16 | 0;
                            }
                            $cz = 0;
                        }
                        if (!$cz) {
                            $cz = var$13.$ordinal0;
                            break a;
                        }
                    }
                }
                $cz = 0;
            }
            var$5[3] = $cz;
            var$5[4] = $river[0];
            var$5[5] = $river[1];
        }
    }
    return $result;
},
aw_Rwg2Exports_ids = () => {
    let $result, var$2, $k;
    aw_Rwg2Exports_$callClinit();
    $result = $rt_createIntArray(256);
    var$2 = $result.data;
    $k = 0;
    while ($k < 256) {
        var$2[$k] = aw_Rwg2Exports_generator.$baseBiomesList.data[$k].$biomeID;
        $k = $k + 1 | 0;
    }
    return $result;
},
aw_Rwg2Exports_main = $args => {
    let $dx, $river, $continents, $ids, $i, $b, $details, $first, var$10, $moves, $viable, $z, $s, $random, $cached, $x, $cx, $cz, $key, $p, $id, $s_0, $points, $type, $center, $x_0, $z_0, $dx_0, var$30, $dz, var$32;
    aw_Rwg2Exports_$callClinit();
    $args = $args.data;
    aw_Rwg2Exports_optimized = 0;
    $dx = $args.length;
    if ($dx > 0 && jl_String_equals($args[0], $rt_s(12))) {
        aw_Rwg2Exports_configure($rt_s(1));
        $river = jl_System_out();
        $continents = jl_StringBuilder_toString(jl_StringBuilder_append(jl_StringBuilder_append(jl_StringBuilder_append(jl_StringBuilder__init_(), $rt_s(13)), jl_String_join($rt_s(14), nmb_Block_names())), $rt_s(15)));
        otcic_JsConsolePrintStream_println($river, $continents);
        return;
    }
    if ($dx > 0 && jl_String_equals($args[0], $rt_s(16))) {
        aw_Rwg2Exports_configure($rt_s(1));
        $ids = ju_TreeSet__init_0();
        $i = 0;
        while ($i < 256) {
            $b = rbr_RealisticBiomeBase_getBiome($i);
            if ($b !== null) {
                $river = jl_Integer_valueOf($b.$baseBiome.$biomeID);
                $continents = $ids;
                ju_TreeSet_add($continents, $river);
                ju_TreeSet_add($continents, jl_Integer_valueOf($b.$riverBiome.$biomeID));
            }
            $i = $i + 1 | 0;
        }
        $river = rs_Support_lavaCaveMarkerBiome;
        if ($river !== null) {
            $river = jl_Integer_valueOf($river.$biomeID);
            ju_TreeSet_add($ids, $river);
        }
        otcic_JsConsolePrintStream_println0(jl_System_out(), $ids);
        return;
    }
    $details = $dx > 0 && jl_String_equals($args[0], $rt_s(17)) ? 1 : 0;
    $river = jl_System_out();
    $continents = !$details ? $rt_s(18) : $rt_s(19);
    otcic_JSStdoutPrintStream_print($river, $continents);
    $first = 1;
    var$10 = $rt_createArray(jl_String, 5).data;
    var$10[0] = $rt_s(1);
    var$10[1] = $rt_s(20);
    var$10[2] = $rt_s(21);
    var$10[3] = $rt_s(22);
    var$10[4] = $rt_s(23);
    $moves = var$10.length;
    $viable = 0;
    $z = $rt_compare($dx, 1);
    a: while (true) {
        if ($viable >= $moves) {
            otcic_JSStdoutPrintStream_print(jl_System_out(), $rt_s(24));
            if ($details) {
                otcic_JSStdoutPrintStream_print(jl_System_out(), $rt_s(25));
                $dx = 1;
                $args = $rt_createArray(jl_String, 5).data;
                $args[0] = $rt_s(1);
                $args[1] = $rt_s(20);
                $args[2] = $rt_s(21);
                $args[3] = $rt_s(22);
                $args[4] = $rt_s(23);
                $details = $args.length;
                $first = 0;
                while ($first < $details) {
                    $s = $args[$first];
                    aw_Rwg2Exports_configure($s);
                    $random = ju_Random__init_(jl_Long_parseLong($s));
                    $cached = aw_Rwg2Exports$3__init_0(64, 0.75, 1);
                    $x = 0;
                    $z = 0;
                    $moves = 0;
                    $viable = 0;
                    b: {
                        c: {
                            while ($moves < 1000) {
                                $cx = jl_Math_floorDiv($x, 16);
                                $cz = jl_Math_floorDiv($z, 16);
                                $key = Long_xor(Long_shl(Long_fromInt($cx), 32), Long_and(Long_fromInt($cz), (4294967295n)));
                                $river = jl_Long_valueOf($key);
                                if (!ju_HashMap_containsKey($cached, $river)) {
                                    $river = jl_Long_valueOf($key);
                                    $p = aw_Rwg2Exports_surfaces($cx, $cz);
                                    ju_LinkedHashMap_put($cached, $river, $p);
                                }
                                $river = jl_Long_valueOf($key);
                                $id = (ju_LinkedHashMap_get($cached, $river)).data[((($z & 15) * 16 | 0) + ($x & 15) | 0) * 4 | 0];
                                nmi_Blocks_$callClinit();
                                if ($id == nmi_Blocks_sand.$id)
                                    break c;
                                if ($id == nmi_Blocks_stone.$id)
                                    break c;
                                $river = $random;
                                $x = $x + (jur_RandomGenerator_nextInt($river, 64) - jur_RandomGenerator_nextInt($river, 64) | 0) | 0;
                                $z = $z + (jur_RandomGenerator_nextInt($river, 64) - jur_RandomGenerator_nextInt($river, 64) | 0) | 0;
                                $moves = $moves + 1 | 0;
                            }
                            break b;
                        }
                        $viable = 1;
                    }
                    if (!$dx)
                        otcic_JSStdoutPrintStream_print(jl_System_out(), $rt_s(26));
                    $dx = 0;
                    $river = jl_System_out();
                    $continents = jl_StringBuilder_toString(jl_StringBuilder_append(jl_StringBuilder_append3(jl_StringBuilder_append(jl_StringBuilder_append0(jl_StringBuilder_append(jl_StringBuilder_append0(jl_StringBuilder_append(jl_StringBuilder_append0(jl_StringBuilder_append(jl_StringBuilder_append(jl_StringBuilder_append(jl_StringBuilder__init_(), $rt_s(27)), $s), $rt_s(28)), $x), $rt_s(29)), $z), $rt_s(30)), $moves), $rt_s(31)), $viable), $rt_s(32)));
                    otcic_JSStdoutPrintStream_print($river, $continents);
                    $first = $first + 1 | 0;
                }
                otcic_JSStdoutPrintStream_print(jl_System_out(), $rt_s(33));
            }
            otcic_JsConsolePrintStream_println1(jl_System_out());
            return;
        }
        $s_0 = var$10[$viable];
        aw_Rwg2Exports_configure($s_0);
        $points = new ju_ArrayList;
        $p = $rt_wrapArray($rt_arraycls($rt_intcls), [$rt_createIntArrayFromData([0, 0]), $rt_createIntArrayFromData([(-1), 2]), $rt_createIntArrayFromData([87, (-143)]), $rt_createIntArrayFromData([(-192), 75]), $rt_createIntArrayFromData([250, 250]), $rt_createIntArrayFromData([(-311), (-223)]), $rt_createIntArrayFromData([1001, (-2049)])]);
        ju_ArrayList__init_1($points, ju_Arrays_asList($p));
        if (Long_eq(aw_Rwg2Exports_seed, Long_ZERO) && $z > 0 && jl_String_equals($rt_s(34), $args[1])) {
            $p = $rt_createIntArrayFromData([448, (-904)]);
            ju_ArrayList_add($points, $p);
        }
        $continents = ru_ContinentalNoise__init_(Long_xor(aw_Rwg2Exports_seed, (7640891576956012809n)));
        $type = 0;
        while ($type < 2) {
            $center = (-9223372036854775808n);
            $x_0 = (-12000);
            while ($x_0 <= 12000 && Long_eq($center, (-9223372036854775808n))) {
                $z_0 = (-12000);
                while ($z_0 <= 12000 && Long_eq($center, (-9223372036854775808n))) {
                    $center = !$type ? ru_ContinentalNoise_getVolcanoCenterCoordinates($continents, $x_0, $z_0) : rw_ChunkManagerRealistic_getLavaCaveCenterCoordinates(aw_Rwg2Exports_manager, $x_0, $z_0);
                    $z_0 = $z_0 + 192 | 0;
                }
                $x_0 = $x_0 + 192 | 0;
            }
            if (Long_eq($center, (-9223372036854775808n)))
                $rt_throw(jl_IllegalStateException__init_($rt_s(35)));
            $cx = jl_Math_floorDiv(Long_hi($center), 16);
            $cz = jl_Math_floorDiv(Long_lo($center), 16);
            $p = $rt_createIntArray(3).data;
            $p[0] = (-3);
            $p[1] = 0;
            $p[2] = 3;
            $x = $p.length;
            $dx = 0;
            while ($dx < $x) {
                $dx_0 = $p[$dx];
                var$30 = $rt_createIntArray(3).data;
                var$30[0] = (-3);
                var$30[1] = 0;
                var$30[2] = 3;
                $dz = var$30.length;
                $z_0 = 0;
                $dx_0 = $cx + $dx_0 | 0;
                while ($z_0 < $dz) {
                    var$32 = $rt_createIntArrayFromData([$dx_0, $cz + var$30[$z_0] | 0]);
                    ju_ArrayList_add($points, var$32);
                    $z_0 = $z_0 + 1 | 0;
                }
                $dx = $dx + 1 | 0;
            }
            $type = $type + 1 | 0;
        }
        d: {
            if ($details) {
                $river = null;
                $x = (-12000);
                $p = $river;
                while ($x <= 12000 && $p === null) {
                    $z_0 = (-12000);
                    while ($z_0 <= 12000 && $p === null) {
                        if (rw_ChunkManagerRealistic_getRiverJunctionStrength(aw_Rwg2Exports_manager, $x, $z_0) > 0.3499999940395355)
                            $p = aw_RiverLandmark_find(aw_Rwg2Exports_manager, $x, $z_0);
                        $z_0 = $z_0 + 32 | 0;
                    }
                    $x = $x + 32 | 0;
                }
                if ($p === null)
                    break a;
                $dx = (-1);
                while (true) {
                    if ($dx > 1)
                        break d;
                    $dz = (-1);
                    while ($dz <= 1) {
                        var$32 = $p.data;
                        var$30 = $rt_createIntArrayFromData([jl_Math_floorDiv(var$32[0], 16) + $dx | 0, jl_Math_floorDiv(var$32[1], 16) + $dz | 0]);
                        ju_ArrayList_add($points, var$30);
                        $dz = $dz + 1 | 0;
                    }
                    $dx = $dx + 1 | 0;
                }
            }
        }
        $continents = ju_AbstractList_iterator($points);
        while (ju_AbstractList$1_hasNext($continents)) {
            $p = ju_AbstractList$1_next($continents);
            if (!$first)
                otcic_JSStdoutPrintStream_print(jl_System_out(), $rt_s(26));
            $first = 0;
            $river = jl_System_out();
            $points = jl_StringBuilder_toString(jl_StringBuilder_append(jl_StringBuilder_append(jl_StringBuilder_append(jl_StringBuilder_append(jl_StringBuilder__init_(), $rt_s(27)), $s_0), $rt_s(36)), ju_Arrays_toString($p)));
            otcic_JSStdoutPrintStream_print($river, $points);
            if (!$details) {
                $p = $p.data;
                $river = jl_System_out();
                $points = jl_StringBuilder_toString(jl_StringBuilder_append(jl_StringBuilder_append(jl_StringBuilder__init_(), $rt_s(37)), ju_Arrays_toString(aw_Rwg2Exports_finalChunk($p[0], $p[1]))));
                otcic_JSStdoutPrintStream_print($river, $points);
            } else {
                var$30 = $p.data;
                $river = jl_System_out();
                $points = jl_StringBuilder_toString(jl_StringBuilder_append(jl_StringBuilder_append(jl_StringBuilder__init_(), $rt_s(38)), ju_Arrays_toString(aw_Rwg2Exports_surfaces(var$30[0], var$30[1]))));
                otcic_JSStdoutPrintStream_print($river, $points);
                $s = jl_System_out();
                $points = jl_StringBuilder_toString(jl_StringBuilder_append0(jl_StringBuilder_append(jl_StringBuilder__init_(), $rt_s(39)), ju_Arrays_hashCode(aw_Rwg2Exports_mask(var$30[0], var$30[1]))));
                otcic_JSStdoutPrintStream_print($s, $points);
                $river = jl_System_out();
                $points = jl_StringBuilder_toString(jl_StringBuilder_append0(jl_StringBuilder_append(jl_StringBuilder__init_(), $rt_s(40)), jl_Float_floatToIntBits(aw_Rwg2Exports_rawHeight((var$30[0] * 16 | 0) + 8 | 0, (var$30[1] * 16 | 0) + 8 | 0))));
                otcic_JSStdoutPrintStream_print($river, $points);
                $river = jl_System_out();
                $points = jl_StringBuilder_toString(jl_StringBuilder_append(jl_StringBuilder_append(jl_StringBuilder__init_(), $rt_s(41)), ju_Arrays_toString(aw_Rwg2Exports_landmarkChunk(var$30[0], var$30[1]))));
                otcic_JSStdoutPrintStream_print($river, $points);
            }
            otcic_JSStdoutPrintStream_print(jl_System_out(), $rt_s(32));
        }
        $viable = $viable + 1 | 0;
    }
    $rt_throw(jl_IllegalStateException__init_($rt_s(42)));
},
aw_Rwg2Exports_access$100 = () => {
    aw_Rwg2Exports_$callClinit();
    return aw_Rwg2Exports_generator;
},
aw_Rwg2Exports_access$200 = () => {
    aw_Rwg2Exports_$callClinit();
    return aw_Rwg2Exports_caves;
},
aw_Rwg2Exports_access$300 = () => {
    aw_Rwg2Exports_$callClinit();
    return aw_Rwg2Exports_manager;
},
aw_Rwg2Exports_access$600 = ($x0, $x1) => {
    aw_Rwg2Exports_$callClinit();
    aw_Rwg2Exports_carveUnderground($x0, $x1);
},
aw_Rwg2Exports_access$700 = () => {
    aw_Rwg2Exports_$callClinit();
    return aw_Rwg2Exports_currentDungeonMask();
};
let aw_Rwg2Exports__clinit_ = () => {
    let var$1, var$2, var$3;
    aw_Rwg2Exports_optimized = 1;
    var$1 = new aw_Rwg2Exports$1;
    ju_LinkedHashMap__init_(var$1, 1024, 0.75, 1);
    aw_Rwg2Exports_biomeCache = var$1;
    aw_Rwg2Exports_sparseScratch = $rt_createIntArray(256);
    var$1 = new aw_Rwg2Exports$2;
    ju_LinkedHashMap__init_(var$1, 128, 0.75, 1);
    aw_Rwg2Exports_heightCache = var$1;
    var$2 = $rt_createArray($rt_arraycls($rt_intcls), 5);
    var$3 = var$2.data;
    var$3[0] = $rt_createIntArrayFromData([0, 0]);
    var$3[1] = $rt_createIntArrayFromData([(-3), (-3)]);
    var$3[2] = $rt_createIntArrayFromData([3, 0]);
    var$3[3] = $rt_createIntArrayFromData([3, 3]);
    var$3[4] = $rt_createIntArrayFromData([0, 3]);
    aw_Rwg2Exports_altarProbes = var$2;
},
aw_Rwg2Exports_configure$exported$0 = var$1 => {
    aw_Rwg2Exports_$callClinit();
    aw_Rwg2Exports_configure($rt_str(var$1));
},
aw_Rwg2Exports_finalChunk$exported$1 = (var$1, var$2) => {
    aw_Rwg2Exports_$callClinit();
    return otji_JS_wrap(aw_Rwg2Exports_finalChunk(var$1, var$2));
},
aw_Rwg2Exports_finalSamples$exported$2 = (var$1, var$2, var$3, var$4, var$5) => {
    let var$6, var$7, var$8, var$9, var$10, var$11, var$12, var$13, var$14, var$15, var$16, var$17, var$18, var$19, var$20, var$21, var$22;
    aw_Rwg2Exports_$callClinit();
    var$6 = var$1;
    var$7 = var$2;
    var$8 = var$3;
    var$9 = var$4;
    var$10 = var$5;
    if (var$10 >= 1 && var$8 >= 1 && var$9 >= 1) {
        aw_BlendCache_setPaged(var$10 < 32 ? 0 : 1);
        var$11 = 16;
        while (var$10 % var$11 | 0) {
            var$11 = var$11 / 2 | 0;
        }
        var$12 = jl_Math_floorMod(var$6, var$11);
        var$13 = jl_Math_floorMod(var$7, var$11);
        var$14 = $rt_createIntArray($rt_imul(var$8, var$9));
        var$15 = var$14.data;
        var$16 = 0;
        while (var$16 < var$9) {
            var$17 = 0;
            while (var$17 < var$8) {
                var$18 = var$16;
                while (var$18 < jl_Math_min(var$9, var$16 + 8 | 0)) {
                    var$19 = var$17;
                    while (var$19 < jl_Math_min(var$8, var$17 + 8 | 0)) {
                        var$20 = var$6 + $rt_imul(var$19, var$10) | 0;
                        var$21 = var$7 + $rt_imul(var$18, var$10) | 0;
                        var$22 = (aw_Rwg2Exports_mapChunk(jl_Math_floorDiv(var$20, 16), jl_Math_floorDiv(var$21, 16), var$11, var$12, var$13)).data;
                        var$20 = var$20 & 15;
                        var$21 = var$21 & 15;
                        var$15[$rt_imul(var$18, var$8) + var$19 | 0] = var$22[var$22.length == 256 ? (var$21 * 16 | 0) + var$20 | 0 : $rt_imul(var$21 / var$11 | 0, 16 / var$11 | 0) + (var$20 / var$11 | 0) | 0];
                        var$19 = var$19 + 1 | 0;
                    }
                    var$18 = var$18 + 1 | 0;
                }
                var$17 = var$17 + 8 | 0;
            }
            var$16 = var$16 + 8 | 0;
        }
        return otji_JS_wrap(var$14);
    }
    var$2 = new jl_IllegalArgumentException;
    jl_RuntimeException__init_(var$2, $rt_s(43));
    $rt_throw(var$2);
},
aw_Rwg2Exports_prepareGpuBlend$exported$3 = (var$1, var$2, var$3, var$4, var$5) => {
    let var$6, var$7, var$8, var$9, var$10;
    aw_Rwg2Exports_$callClinit();
    var$6 = var$1;
    var$7 = var$2;
    var$8 = var$3;
    var$9 = var$4;
    var$10 = var$5;
    return otji_JS_wrap(aw_GpuBlendBatch_prepare(aw_Rwg2Exports_manager, aw_Rwg2Exports_generator, var$6, var$7, var$8, var$9, var$10));
},
aw_Rwg2Exports_acceptGpuBlend$exported$4 = var$1 => {
    let var$2, var$3, var$4, var$5, var$6, var$7, var$8, var$9, var$10, var$11;
    aw_Rwg2Exports_$callClinit();
    if (var$1 === null)
        var$2 = null;
    else {
        var$2 = $rt_createIntArray(var$1.length);
        var$3 = var$2.data;
        var$4 = 0;
        var$5 = var$3.length;
        while (var$4 < var$5) {
            var$6 = var$1[var$4];
            var$3[var$4] = var$6 === null ? null : !(var$6 instanceof $rt_objcls()) ? var$6 : !(var$6 instanceof otji_JSWrapper) ? var$6 : var$6.$js;
            var$4 = var$4 + 1 | 0;
        }
    }
    a: {
        var$2 = var$2.data;
        aw_GpuBlendBatch_$callClinit();
        var$5 = var$2.length;
        if (var$5 == aw_GpuBlendBatch_values && !ju_AbstractCollection_isEmpty(aw_GpuBlendBatch_pending)) {
            var$4 = 0;
            while (true) {
                if (var$4 >= var$5) {
                    var$5 = 0;
                    var$7 = ju_AbstractList_iterator(aw_GpuBlendBatch_pending);
                    while (ju_AbstractList$1_hasNext(var$7)) {
                        var$1 = ju_AbstractList$1_next(var$7);
                        var$3 = $rt_createFloatArray(var$1.$ids0.data.length);
                        var$8 = var$3.data;
                        var$9 = 0;
                        var$10 = var$8.length;
                        while (var$9 < var$10) {
                            var$4 = var$5 + 1 | 0;
                            var$8[var$9] = $rt_intBitsToFloat(var$2[var$5]);
                            var$9 = var$9 + 1 | 0;
                            var$5 = var$4;
                        }
                        var$4 = var$1.$x2;
                        var$9 = var$1.$z2;
                        var$8 = var$1.$ids0;
                        aw_BlendWeights_$callClinit();
                        var$10 = var$4 >> 3 & 127 | (var$9 >> 3 & 63) << 7;
                        aw_BlendWeights_entries.data[var$10] = aw_BlendWeights$Entry__init_(var$8, var$3);
                        aw_BlendWeights_xs.data[var$10] = var$4;
                        aw_BlendWeights_zs.data[var$10] = var$9;
                    }
                    aw_GpuBlendBatch_clear();
                    var$4 = 1;
                    break a;
                }
                var$11 = $rt_intBitsToFloat(var$2[var$4]);
                if (!(var$11 > 0.0))
                    break;
                if (!(var$11 < 1.0099999904632568))
                    break;
                var$4 = var$4 + 1 | 0;
            }
            aw_GpuBlendBatch_clear();
            var$4 = 0;
        } else {
            aw_GpuBlendBatch_clear();
            var$4 = 0;
        }
    }
    return !!var$4;
},
aw_Rwg2Exports_referenceGpuBlend$exported$5 = () => {
    let var$1, var$2, var$3, var$4, var$5, var$6, var$7, var$8, var$9, var$10, var$11, var$12;
    aw_Rwg2Exports_$callClinit();
    aw_GpuBlendBatch_$callClinit();
    var$1 = $rt_createIntArray(aw_GpuBlendBatch_values);
    var$2 = var$1.data;
    var$3 = 0;
    var$4 = ju_AbstractList_iterator(aw_GpuBlendBatch_pending);
    while (ju_AbstractList$1_hasNext(var$4)) {
        var$5 = ju_AbstractList$1_next(var$4);
        var$6 = $rt_createFloatArray(256).data;
        var$7 = 0;
        while (var$7 < 289) {
            var$8 = var$5.$samples.data[var$7];
            var$6[var$8] = Math.fround(var$6[var$8] + aw_GpuBlendBatch_field.data[(var$7 / 17 | 0) + ((var$7 % 17 | 0) * 17 | 0) | 0]);
            var$7 = var$7 + 1 | 0;
        }
        var$9 = var$5.$ids0.data;
        var$10 = var$9.length;
        var$11 = 0;
        while (var$11 < var$10) {
            var$12 = var$9[var$11];
            var$8 = var$3 + 1 | 0;
            var$2[var$3] = $rt_floatToRawIntBits(var$6[var$12]);
            var$11 = var$11 + 1 | 0;
            var$3 = var$8;
        }
    }
    return otji_JS_wrap(var$1);
},
aw_Rwg2Exports_cancelGpuBlend$exported$6 = () => {
    aw_Rwg2Exports_$callClinit();
    aw_GpuBlendBatch_clear();
},
aw_Rwg2Exports_structureBlocks$exported$7 = (var$1, var$2) => {
    let var$3, var$4, var$5, var$6;
    aw_Rwg2Exports_$callClinit();
    aw_Rwg2Exports_underground(var$1, var$2);
    var$3 = $rt_createShortArray(65536).data;
    var$4 = 0;
    var$5 = var$3.length;
    while (var$4 < var$5) {
        var$1 = aw_Rwg2Exports_generator.$chunkBlocks.data[var$4];
        if (var$1 !== null)
            var$6 = var$1.$id;
        else {
            nmi_Blocks_$callClinit();
            var$6 = nmi_Blocks_air.$id;
        }
        var$3[var$4] = var$6 << 16 >> 16;
        var$4 = var$4 + 1 | 0;
    }
    var$1 = new Int16Array(var$5);
    var$4 = 0;
    while (var$4 < var$5) {
        var$6 = var$3[var$4];
        var$1[var$4] = var$6;
        var$4 = var$4 + 1 | 0;
    }
    return var$1;
},
aw_Rwg2Exports_altarSurface$exported$8 = (var$1, var$2) => {
    aw_Rwg2Exports_$callClinit();
    return aw_Rwg2Exports_altarSurface(var$1, var$2);
},
aw_Rwg2Exports_mask$exported$9 = (var$1, var$2) => {
    aw_Rwg2Exports_$callClinit();
    return otji_JS_wrap0(aw_Rwg2Exports_mask(var$1, var$2));
},
aw_Rwg2Exports_dungeonPointChunk$exported$10 = (var$1, var$2) => {
    let var$3, var$4, var$5, var$6, var$7, var$8, var$9, $$je;
    aw_Rwg2Exports_$callClinit();
    var$3 = var$1;
    var$4 = var$2;
    var$1 = new aw_Rwg2Exports$DungeonPoint;
    var$5 = $rt_createByteArray(256);
    var$1.$landmarks = var$5;
    var$1.$cx = var$3;
    var$1.$cz = var$4;
    var$2 = new aw_DungeonReach;
    aw_DungeonReach_$callClinit();
    var$2.$bits = $rt_createIntArray(2048);
    var$2.$originX = var$3 * 16 | 0;
    var$2.$originZ = var$4 * 16 | 0;
    var$1.$reach = var$2;
    ju_Arrays_fill2(var$5, (-1));
    rc_SettingsConfig_$callClinit();
    if (rc_SettingsConfig_generateCaves) {
        aw_DungeonReach_active = var$1.$reach;
        a: {
            try {
                var$6 = aw_Rwg2Exports_access$200();
                var$7 = null;
                var$8 = (aw_Rwg2Exports_access$100()).$worldObj;
                var$9 = (aw_Rwg2Exports_access$100()).$chunkBlocks;
                nmwg_MapGenBase_generate(var$6, var$7, var$8, var$3, var$4, var$9);
                break a;
            } catch ($$e) {
                $$je = $rt_wrapException($$e);
                var$1 = $$je;

            }
            aw_DungeonReach_clear();
            $rt_throw(var$1);
        }
        aw_DungeonReach_clear();
    }
    return var$1;
},
aw_Rwg2Exports_dungeonRawOcean$exported$11 = (var$1, var$2) => {
    let var$3, var$4;
    aw_Rwg2Exports_$callClinit();
    var$3 = var$1;
    var$4 = var$2;
    return !!(aw_BlendCache_sample(aw_Rwg2Exports_manager, var$3, var$4) instanceof rbro_RealisticBiomeOcean);
},
aw_Rwg2Exports_dungeonContinent$exported$12 = () => {
    aw_Rwg2Exports_$callClinit();
    return rw_ChunkManagerRealistic_dungeonContinent(aw_Rwg2Exports_manager);
},
aw_Rwg2Exports_dungeonLakeIsLava$exported$13 = (var$1, var$2) => {
    let var$3, var$4;
    aw_Rwg2Exports_$callClinit();
    var$3 = var$1;
    var$4 = var$2;
    return !!(rw_ChunkManagerRealistic_dungeonContinent(aw_Rwg2Exports_manager) !== null && Long_ne(rw_ChunkManagerRealistic_getLavaCaveCoordinates(aw_Rwg2Exports_manager, var$3, var$4), (-9223372036854775808n)) ? 1 : 0);
},
aw_Rwg2Exports_rawHeight$exported$14 = (var$1, var$2) => {
    aw_Rwg2Exports_$callClinit();
    return aw_Rwg2Exports_rawHeight(var$1, var$2);
},
aw_Rwg2Exports_oreTerrainHeight$exported$15 = (var$1, var$2, var$3) => {
    let var$4, var$5, var$6;
    aw_Rwg2Exports_$callClinit();
    var$1 = $rt_str(var$1);
    var$4 = var$2;
    var$5 = var$3;
    var$6 = jl_Long_parseLong(var$1);
    var$1 = aw_Rwg2Exports_manager;
    if (!(var$1 !== null && Long_eq(var$6, aw_Rwg2Exports_seed))) {
        if (!(aw_Rwg2Exports_oreManager !== null && Long_eq(var$6, aw_Rwg2Exports_oreSeed))) {
            if (!aw_Rwg2Exports_initialized) {
                rbb_BaseBiomes_load();
                rs_Support_init();
                aw_Rwg2Exports_initialized = 1;
            }
            aw_Rwg2Exports_oreManager = rw_ChunkManagerRealistic__init_(var$6, 1);
            aw_Rwg2Exports_oreSeed = var$6;
        }
        var$1 = aw_Rwg2Exports_oreManager;
    }
    return Long_eq(rw_ChunkManagerRealistic_getVolcanoVicinityCoordinates(var$1, var$4, var$5), (-9223372036854775808n)) ? rw_ChunkManagerRealistic_getNoiseAt(var$1, var$4, var$5) : 255.0;
},
aw_Rwg2Exports_surfaces$exported$16 = (var$1, var$2) => {
    aw_Rwg2Exports_$callClinit();
    return otji_JS_wrap(aw_Rwg2Exports_surfaces(var$1, var$2));
},
aw_Rwg2Exports_landmarkChunk$exported$17 = (var$1, var$2) => {
    aw_Rwg2Exports_$callClinit();
    return otji_JS_wrap(aw_Rwg2Exports_landmarkChunk(var$1, var$2));
},
aw_Rwg2Exports_landmarkChunkParts$exported$18 = (var$1, var$2, var$3) => {
    aw_Rwg2Exports_$callClinit();
    return otji_JS_wrap(aw_Rwg2Exports_landmarkChunkParts(var$1, var$2, var$3));
},
aw_Rwg2Exports_riverCandidateMask$exported$19 = (var$1, var$2) => {
    let var$3, var$4;
    aw_Rwg2Exports_$callClinit();
    var$3 = var$1;
    var$4 = var$2;
    return rw_ChunkManagerRealistic_mapRiverCandidates(aw_Rwg2Exports_manager, var$3 * 16 | 0, var$4 * 16 | 0);
},
aw_Rwg2Exports_riverJunctionMaximum$exported$20 = (var$1, var$2) => {
    let var$3, var$4, var$5, var$6, var$7;
    aw_Rwg2Exports_$callClinit();
    var$3 = var$1;
    var$4 = var$2;
    var$5 = (-1.0);
    var$6 = 0;
    var$3 = var$3 * 16 | 0;
    var$7 = var$4 * 16 | 0;
    while (var$6 < 16) {
        var$4 = 0;
        while (var$4 < 16) {
            var$5 = jl_Math_max(var$5, rw_ChunkManagerRealistic_getRiverJunctionStrength(aw_Rwg2Exports_manager, var$3 + var$6 | 0, var$7 + var$4 | 0));
            var$4 = var$4 + 2 | 0;
        }
        var$6 = var$6 + 2 | 0;
    }
    return var$5;
},
aw_Rwg2Exports_villageViable$exported$21 = (var$1, var$2) => {
    let var$3, var$4, var$5, var$6, var$7, var$8, var$9, var$10;
    aw_Rwg2Exports_$callClinit();
    var$3 = var$1;
    var$4 = var$2;
    var$1 = aw_Rwg2Exports_manager;
    ju_Collections_$callClinit();
    var$5 = jl_Math_min(32, jl_Math_max0(0, 0));
    var$6 = Infinity;
    var$7 = (-Infinity);
    var$8 = (-2);
    a: {
        b: while (true) {
            if (var$8 > 2) {
                var$3 = !(Math.fround(var$7 - var$6) < 8.0) ? 0 : 1;
                break a;
            }
            var$9 = (-2);
            while (var$9 <= 2) {
                var$10 = rw_ChunkManagerRealistic_getNoiseAt(var$1, var$3 + ($rt_imul(var$8, var$5) / 2 | 0) | 0, var$4 + ($rt_imul(var$9, var$5) / 2 | 0) | 0);
                if (var$10 < 63.0)
                    break b;
                if (var$10 < var$6)
                    var$6 = var$10;
                if (var$10 > var$7)
                    var$7 = var$10;
                var$9 = var$9 + 1 | 0;
            }
            var$8 = var$8 + 1 | 0;
        }
        var$3 = 0;
    }
    return !!var$3;
},
aw_Rwg2Exports_previewSamples$exported$22 = (var$1, var$2, var$3, var$4, var$5) => {
    let var$6, var$7, var$8, var$9, var$10, var$11, var$12, var$13, var$14;
    aw_Rwg2Exports_$callClinit();
    var$6 = var$1;
    var$7 = var$2;
    var$8 = var$3;
    var$9 = var$4;
    var$10 = var$5;
    var$11 = $rt_createIntArray($rt_imul(var$8, var$9));
    var$12 = var$11.data;
    var$13 = 0;
    while (var$13 < var$9) {
        var$14 = 0;
        while (var$14 < var$8) {
            var$12[$rt_imul(var$13, var$8) + var$14 | 0] = (rw_ChunkManagerRealistic_getBiomeGenAt(aw_Rwg2Exports_manager, var$6 + $rt_imul(var$14, var$10) | 0, var$7 + $rt_imul(var$13, var$10) | 0)).$biomeID;
            var$14 = var$14 + 1 | 0;
        }
        var$13 = var$13 + 1 | 0;
    }
    return otji_JS_wrap(var$11);
},
jl_ClassCastException = $rt_classWithoutFields(jl_RuntimeException),
otp_Platform = $rt_classWithoutFields(),
otp_Platform_clone = var$1 => {
    let copy = new var$1.constructor();
    for (let field in var$1) {
        if (var$1.hasOwnProperty(field)) {
            copy[field] = var$1[field];
        }
    }
    return copy;
},
otp_Platform_launchThread = var$1 => {
    let var$2, var$3, var$4, var$5;
    var$1 = var$1.$_0;
    if (!jl_Object_isEmptyMonitor(var$1)) {
        var$2 = var$1.$monitor;
        if (var$2.$owner === null) {
            var$1 = var$2.$enteringThreads;
            if (var$1 !== null && !ju_ArrayDeque_isEmpty(var$1)) {
                var$1 = var$2.$enteringThreads;
                var$3 = var$1.$head0;
                if (var$3 == var$1.$tail0)
                    var$4 = null;
                else {
                    var$5 = var$1.$array0.data;
                    var$4 = var$5[var$3];
                    var$5[var$3] = null;
                    var$1.$head0 = ju_ArrayDeque_modInc(var$3, var$5.length);
                    var$1.$version = var$1.$version + 1 | 0;
                }
                if (var$4 === null) {
                    var$1 = new ju_NoSuchElementException;
                    jl_Exception__init_(var$1);
                    $rt_throw(var$1);
                }
                var$4 = var$4;
                var$2.$enteringThreads = null;
                var$1 = var$4;
                var$2 = var$1.$_01;
                var$4 = var$1.$_10;
                var$3 = var$1.$_20;
                var$1 = var$1.$_3;
                jl_Thread_setCurrentThread(var$2);
                var$4 = var$4.$monitor;
                var$4.$owner = var$2;
                var$4.$count = var$4.$count + var$3 | 0;
                var$2 = null;
                otpp_AsyncCallbackWrapper_complete(var$1, var$2);
            }
        }
    }
},
otp_Platform_schedule = (var$1, var$2) => {
    setTimeout(() => {
        otp_Platform_launchThread(var$1);
    }, var$2);
},
otji_JS = $rt_classWithoutFields(),
otji_JS_wrap0 = var$1 => {
    let var$2, $result, $i, var$5;
    if (var$1 === null)
        return null;
    var$1 = var$1.data;
    var$2 = var$1.length;
    $result = new Int8Array(var$2);
    $i = 0;
    while ($i < var$2) {
        var$5 = var$1[$i];
        $result[$i] = var$5;
        $i = $i + 1 | 0;
    }
    return $result;
},
otji_JS_wrap = $array => {
    let var$2, $result, $i, var$5;
    if ($array === null)
        return null;
    $array = $array.data;
    var$2 = $array.length;
    $result = new Int32Array(var$2);
    $i = 0;
    while ($i < var$2) {
        var$5 = $array[$i];
        $result[$i] = var$5;
        $i = $i + 1 | 0;
    }
    return $result;
},
otci_IntegerUtil = $rt_classWithoutFields(),
jl_System = $rt_classWithoutFields(),
jl_System_outCache = null,
jl_System_out = () => {
    let var$1, var$2, var$3;
    if (jl_System_outCache === null) {
        var$1 = new otcic_JSStdoutPrintStream;
        var$2 = null;
        var$3 = null;
        var$1.$out0 = var$2;
        var$1.$sb = jl_StringBuilder__init_();
        var$1.$buffer0 = $rt_createCharArray(32);
        var$1.$autoFlush = 0;
        var$1.$charset = var$3;
        jl_System_outCache = var$1;
    }
    return jl_System_outCache;
},
jl_System_currentTimeMillis = () => {
    return Long_fromNumber((new Date()).getTime());
};
function nmb_Block() {
    let a = this; jl_Object.call(a);
    a.$id = 0;
    a.$name = null;
}
let nmb_Block_registry = null,
nmb_Block_$callClinit = () => {
    nmb_Block_$callClinit = $rt_eraseClinit(nmb_Block);
    nmb_Block__clinit_();
},
nmb_Block_named = $name => {
    let $b, var$3;
    nmb_Block_$callClinit();
    $b = ju_LinkedHashMap_get(nmb_Block_registry, $name);
    if ($b === null) {
        $b = new nmb_Block;
        $b.$name = $name;
        var$3 = nmb_Block_registry;
        $b.$id = var$3.$elementCount;
        ju_LinkedHashMap_put(var$3, $name, $b);
    }
    return $b;
},
nmb_Block_names = () => {
    let var$1, var$2, var$3;
    nmb_Block_$callClinit();
    var$1 = nmb_Block_registry;
    if (var$1.$cachedKeySet === null) {
        var$2 = new ju_LinkedHashMapKeySet;
        var$2.$base = var$1;
        var$2.$reversed = 0;
        var$1.$cachedKeySet = var$2;
    }
    var$1 = var$1.$cachedKeySet;
    var$3 = $rt_createArray(jl_String, 0);
    return ju_AbstractCollection_toArray(var$1, var$3);
},
nmb_Block__clinit_ = () => {
    let var$1;
    var$1 = new ju_LinkedHashMap;
    ju_HashMap__init_1(var$1);
    var$1.$accessOrder = 0;
    var$1.$head = null;
    nmb_Block_registry = var$1;
},
jl_Iterable = $rt_classWithoutFields(0),
ju_Collection = $rt_classWithoutFields(0),
ju_AbstractCollection = $rt_classWithoutFields(),
ju_AbstractCollection_isEmpty = $this => {
    return $this.$size0 ? 0 : 1;
},
ju_AbstractCollection_toArray = ($this, $a) => {
    let var$2, $i, var$4, $iter;
    var$2 = $a.data;
    $i = $this.$size();
    var$4 = var$2.length;
    if (var$4 < $i)
        $a = jlr_Array_newInstance(jl_Class_getComponentType(jl_Object_getClass($a)), $i);
    else
        while ($i < var$4) {
            var$2[$i] = null;
            $i = $i + 1 | 0;
        }
    $i = 0;
    $iter = $this.$iterator();
    while ($iter.$hasNext()) {
        var$2 = $a.data;
        var$4 = $i + 1 | 0;
        var$2[$i] = $iter.$next();
        $i = var$4;
    }
    return $a;
},
ju_AbstractCollection_addAll = ($this, $c) => {
    let $changed, var$3;
    $changed = 0;
    var$3 = ju_AbstractList_iterator($c);
    while (ju_AbstractList$1_hasNext(var$3)) {
        $c = ju_AbstractList$1_next(var$3);
        if (!ju_ArrayList_add($this, $c))
            continue;
        $changed = 1;
    }
    return $changed;
},
ju_Set = $rt_classWithoutFields(0),
ju_AbstractSet = $rt_classWithoutFields(ju_AbstractCollection),
ju_AbstractSet_equals = ($this, $obj) => {
    let $other, var$3, var$4, $iter;
    if ($this === $obj)
        return 1;
    if (!$rt_isInstance($obj, ju_Set))
        return 0;
    $other = $obj;
    $obj = $this;
    var$3 = ju_HashSet_size($obj);
    $other = $other;
    if (var$3 != ju_HashSet_size($other))
        return 0;
    $other = $other.$backingMap;
    if ($other.$cachedKeySet === null) {
        var$4 = new ju_HashMap$1;
        var$4.$this$01 = $other;
        $other.$cachedKeySet = var$4;
    }
    $iter = $other.$cachedKeySet.$iterator();
    while ($iter.$hasNext()) {
        $other = $iter.$next();
        if (ju_HashMap_containsKey($obj.$backingMap, $other))
            continue;
        else
            return 0;
    }
    return 1;
},
jl_Cloneable = $rt_classWithoutFields(0),
ju_SequencedCollection = $rt_classWithoutFields(0),
ju_SequencedSet = $rt_classWithoutFields(0),
ju_SortedSet = $rt_classWithoutFields(0),
ju_NavigableSet = $rt_classWithoutFields(0);
function ju_TreeSet() {
    ju_AbstractSet.call(this);
    this.$map3 = null;
}
let ju_TreeSet_VALUE = null,
ju_TreeSet_$callClinit = () => {
    ju_TreeSet_$callClinit = $rt_eraseClinit(ju_TreeSet);
    ju_TreeSet__clinit_();
},
ju_TreeSet__init_ = $this => {
    let var$1, var$2;
    ju_TreeSet_$callClinit();
    var$1 = new ju_TreeMap;
    var$2 = null;
    var$1.$originalComparator = var$2;
    if (var$2 === null) {
        ju_Comparator$NaturalOrder_$callClinit();
        var$2 = ju_Comparator$NaturalOrder_INSTANCE;
    }
    var$1.$comparator = var$2;
    $this.$map3 = var$1;
},
ju_TreeSet__init_0 = () => {
    let var_0 = new ju_TreeSet();
    ju_TreeSet__init_(var_0);
    return var_0;
},
ju_TreeSet_add = ($this, $e) => {
    let var$2, var$3, var$4, var$5, var$6, var$7;
    var$2 = $this.$map3;
    ju_TreeSet_$callClinit();
    var$3 = ju_TreeSet_VALUE;
    var$4 = ju_TreeMap_getOrCreateNode(var$2, var$2.$root, $e);
    var$2.$root = var$4;
    ju_Comparator$NaturalOrder_compare(var$2.$comparator, $e, $e);
    a: {
        while (true) {
            if (var$4 === null) {
                var$4 = null;
                break a;
            }
            var$5 = var$2.$comparator;
            var$6 = var$4.$key;
            var$7 = ju_Comparator$NaturalOrder_compare(var$5, $e, var$6);
            if (!var$7)
                break;
            var$4 = var$7 >= 0 ? var$4.$right : var$4.$left;
        }
    }
    var$4 = var$4;
    $e = ju_AbstractMap$SimpleEntry_setValue(var$4, var$3);
    ju_AbstractMap$SimpleEntry_setValue(var$4, var$3);
    var$2.$modCount2 = var$2.$modCount2 + 1 | 0;
    return $e !== null ? 0 : 1;
},
ju_TreeSet__clinit_ = () => {
    ju_TreeSet_VALUE = new jl_Object;
},
rs_Support = $rt_classWithoutFields(),
rs_Support_biomes_snow = null,
rs_Support_biomes_cold = null,
rs_Support_biomes_hot = null,
rs_Support_biomes_wet = null,
rs_Support_biomes_small = null,
rs_Support_biomes_test = null,
rs_Support_snow = null,
rs_Support_cold = null,
rs_Support_hot = null,
rs_Support_wet = null,
rs_Support_volcanoIsland = null,
rs_Support_taintedLand = null,
rs_Support_lavaCaveMarkerBiome = null,
rs_Support_lavaCaveSmolderingGrass = null,
rs_Support_oceanShallowKelp = null,
rs_Support_oceanShallowSnow = null,
rs_Support_oceanShallowCold = null,
rs_Support_oceanShallowTemperate = null,
rs_Support_oceanShallowCoral = null,
rs_Support_oceanShallowHot = null,
rs_Support_oceanShallowWet = null,
rs_Support_oceanDeep = null,
rs_Support_oceanDeepSnow = null,
rs_Support_oceanDeepCold = null,
rs_Support_oceanDeepHot = null,
rs_Support_oceanDeepWet = null,
rs_Support_init = () => {
    rs_Support_init0(1);
},
rs_Support_init0 = $loadModBiomes => {
    let $icePlainsSpikes, $sunflowerPlains, var$4, var$5, var$6, var$7, var$8, var$9, var$10, var$11, var$12;
    rs_Support_snow = rs_Support$BiomeLists__init_();
    rs_Support_cold = rs_Support$BiomeLists__init_();
    rs_Support_hot = rs_Support$BiomeLists__init_();
    $icePlainsSpikes = rs_Support$BiomeLists__init_();
    rs_Support_wet = $icePlainsSpikes;
    rs_Support_biomes_snow = rs_Support_snow.$core;
    rs_Support_biomes_cold = rs_Support_cold.$core;
    rs_Support_biomes_hot = rs_Support_hot.$core;
    rs_Support_biomes_wet = $icePlainsSpikes.$core;
    rs_Support_biomes_small = ju_ArrayList__init_();
    rs_Support_biomes_test = ju_ArrayList__init_();
    rbr_RealisticBiomeBase_$callClinit();
    $sunflowerPlains = rbr_RealisticBiomeBase_hotPlainsCanyonIsland;
    $sunflowerPlains.$displayName = $rt_s(44);
    rs_Support$BiomeCategory_$callClinit();
    var$4 = rs_Support$BiomeCategory_HOT;
    rs_Support$BiomePlacement_$callClinit();
    rs_Support_addBiome($sunflowerPlains, var$4, rs_Support$BiomePlacement_LARGE_ISLAND);
    var$5 = new rs_RealisticBiomeSupport;
    nmwb_BiomeGenBase_$callClinit();
    var$6 = nmwb_BiomeGenBase_mushroomIsland;
    $icePlainsSpikes = ra_RWGBiomes_baseRiverWet;
    $sunflowerPlains = new rt_TerrainSmallIsland;
    var$7 = new rs_SurfaceGrassland;
    var$8 = var$6.$topBlock;
    var$9 = var$6.$fillerBlock;
    nmi_Blocks_$callClinit();
    rs_SurfaceGrassland__init_(var$7, var$8, var$9, nmi_Blocks_stone, nmi_Blocks_cobblestone);
    rs_RealisticBiomeSupport__init_(var$5, var$6, $icePlainsSpikes, $sunflowerPlains, var$7);
    rs_Support_addBiome(var$5, rs_Support$BiomeCategory_WET, rs_Support$BiomePlacement_SMALL_ISLAND);
    $icePlainsSpikes = nmwb_BiomeGenBase_getBiome(nmwb_BiomeGenBase_icePlains.$biomeID + 128 | 0);
    rs_Support_addBiome(rs_RealisticBiomeSupport__init_0($icePlainsSpikes, ra_RWGBiomes_baseRiverIce, rt_TerrainHighland__init_(0.0, 140.0, 68.0, 200.0), rs_SurfaceGrassland__init_0($icePlainsSpikes.$topBlock, $icePlainsSpikes.$fillerBlock, nmi_Blocks_stone, nmi_Blocks_cobblestone)), rs_Support$BiomeCategory_SNOW, rs_Support$BiomePlacement_SMALL);
    $sunflowerPlains = nmwb_BiomeGenBase_getBiome(nmwb_BiomeGenBase_plains.$biomeID + 128 | 0);
    rs_Support_addBiome(rs_RealisticBiomeSupport__init_0($sunflowerPlains, ra_RWGBiomes_baseRiverTemperate, new rt_TerrainMarsh, rs_SurfaceGrassland__init_0($sunflowerPlains.$topBlock, $sunflowerPlains.$fillerBlock, nmi_Blocks_stone, nmi_Blocks_cobblestone)), rs_Support$BiomeCategory_COLD, rs_Support$BiomePlacement_SMALL);
    rs_Support_volcanoIsland = null;
    rs_Support_taintedLand = null;
    rs_Support_lavaCaveMarkerBiome = null;
    rs_Support_lavaCaveSmolderingGrass = null;
    rs_Support_oceanShallowSnow = rbro_RealisticBiomeOcean__init_(ra_RWGBiomes_baseOceanCold, 1, 0, $rt_s(45));
    $icePlainsSpikes = rbro_RealisticBiomeOcean__init_(ra_RWGBiomes_baseOceanCold, 1, 0, $rt_s(46));
    rs_Support_oceanShallowCold = $icePlainsSpikes;
    rs_Support_oceanShallowKelp = $icePlainsSpikes;
    rs_Support_oceanShallowTemperate = $icePlainsSpikes;
    rs_Support_oceanShallowCoral = $icePlainsSpikes;
    rs_Support_oceanShallowHot = rbro_RealisticBiomeOcean__init_(ra_RWGBiomes_baseOceanHot, 1, 0, $rt_s(47));
    rs_Support_oceanShallowWet = rbro_RealisticBiomeOcean__init_(ra_RWGBiomes_baseOceanWet, 1, 0, $rt_s(48));
    rs_Support_oceanDeepSnow = rbro_RealisticBiomeOcean__init_(ra_RWGBiomes_baseOceanCold, 0, 0, $rt_s(49));
    rs_Support_oceanDeepCold = rbro_RealisticBiomeOcean__init_(nmwb_BiomeGenBase_deepOcean, 0, 0, $rt_s(50));
    rs_Support_oceanDeepHot = rbro_RealisticBiomeOcean__init_(ra_RWGBiomes_baseOceanHot, 0, 0, $rt_s(51));
    rs_Support_oceanDeepWet = rbro_RealisticBiomeOcean__init_(ra_RWGBiomes_baseOceanWet, 0, 0, $rt_s(52));
    rs_Support_oceanDeep = rs_Support_oceanDeepCold;
    if ($loadModBiomes && cmfc_Loader_isModLoaded($rt_s(53)))
        rs_SupportBOP_init();
    if ($loadModBiomes && cmfc_Loader_isModLoaded($rt_s(54))) {
        var$10 = nmwb_BiomeGenBase_registry;
        $loadModBiomes = 0;
        while (true) {
            var$11 = var$10.data;
            if ($loadModBiomes >= var$11.length)
                break;
            if (var$11[$loadModBiomes] !== null) {
                if (jl_String_equals($rt_s(55), var$11[$loadModBiomes].$biomeName)) {
                    $icePlainsSpikes = new rs_RealisticBiomeSupport;
                    $sunflowerPlains = var$11[$loadModBiomes];
                    var$4 = ra_RWGBiomes_baseRiverTemperate;
                    var$12 = new rt_TerrainSmallSupport;
                    rt_TerrainBase__init_(var$12);
                    rs_RealisticBiomeSupport__init_($icePlainsSpikes, $sunflowerPlains, var$4, var$12, rs_SurfaceGrassland__init_0(var$11[$loadModBiomes].$topBlock, var$11[$loadModBiomes].$fillerBlock, nmi_Blocks_stone, nmi_Blocks_cobblestone));
                    rs_Support_taintedLand = $icePlainsSpikes;
                    rs_Support_addBiome0($icePlainsSpikes, rs_Support$BiomeCategory_SMALL);
                }
                if (jl_String_equals($rt_s(56), var$11[$loadModBiomes].$biomeName)) {
                    rs_Support_addBiome(rs_RealisticBiomeSupport__init_0(var$11[$loadModBiomes], ra_RWGBiomes_baseRiverCold, rt_TerrainSwampMountain__init_(135.0, 300.0), rs_SurfaceGrassland__init_0(var$11[$loadModBiomes].$topBlock, var$11[$loadModBiomes].$fillerBlock, nmi_Blocks_stone, nmi_Blocks_cobblestone)), rs_Support$BiomeCategory_SNOW, rs_Support$BiomePlacement_SMALL_ISLAND);
                    rs_Support_addBiome(rs_RealisticBiomeSupport__init_0(var$11[$loadModBiomes], ra_RWGBiomes_baseRiverCold, rt_TerrainSwampMountain__init_(135.0, 300.0), rs_SurfaceGrassland__init_0(var$11[$loadModBiomes].$topBlock, var$11[$loadModBiomes].$fillerBlock, nmi_Blocks_stone, nmi_Blocks_cobblestone)), rs_Support$BiomeCategory_COLD, rs_Support$BiomePlacement_SMALL_ISLAND);
                }
            }
            $loadModBiomes = $loadModBiomes + 1 | 0;
        }
    }
    $icePlainsSpikes = rs_Support_snow;
    rs_Support_rebuildExtremeBorderMountains($icePlainsSpikes.$hotBorder, $icePlainsSpikes.$veryHotBorder);
    $icePlainsSpikes = rs_Support_cold;
    rs_Support_rebuildExtremeBorderMountains($icePlainsSpikes.$hotBorder, $icePlainsSpikes.$veryHotBorder);
    $icePlainsSpikes = rs_Support_hot;
    rs_Support_rebuildExtremeBorderMountains($icePlainsSpikes.$coldBorder, $icePlainsSpikes.$veryColdBorder);
    $icePlainsSpikes = rs_Support_wet;
    rs_Support_rebuildExtremeBorderMountains($icePlainsSpikes.$coldBorder, $icePlainsSpikes.$veryColdBorder);
},
rs_Support_rebuildExtremeBorderMountains = ($biomes, $target) => {
    let var$3, $biome, var$5, var$6, var$7, var$8;
    if (!ju_AbstractCollection_isEmpty($target))
        $biomes = ju_ArrayList__init_2($target);
    $target = $target;
    ju_ArrayList_clear($target);
    var$3 = ju_AbstractList_iterator($biomes);
    while (ju_AbstractList$1_hasNext(var$3)) {
        $biome = ju_AbstractList$1_next(var$3);
        if (!($biome instanceof rbrl_RealisticBiomeMountainChain)) {
            rbrl_RealisticBiomeMountainChain_$callClinit();
            $biomes = rbrl_RealisticBiomeMountainChain_VARIANTS.data[$biome.$biomeID0];
            if ($biomes !== null)
                $biome = $biomes;
            else {
                var$5 = new rbrl_RealisticBiomeMountainChain;
                rbr_RealisticBiomeBase__init_(var$5, 0, $biome.$baseBiome, $biome.$beachBiome, $biome.$riverBiome);
                var$5.$terrain10 = rt_TerrainHilly__init_0(230.0, 120.0, 0.0, 260.0, 120.0);
                var$5.$backingBiome = $biome;
                $biomes = $biome.$baseBiome;
                var$6 = $biomes.$topBlock;
                var$7 = $biomes.$fillerBlock;
                $biomes = new rs_SurfaceMountainStoneMix1;
                var$8 = null;
                nmi_Blocks_$callClinit();
                rs_SurfaceMountainStoneMix1__init_($biomes, var$6, var$7, 0, var$8, 0.0, 1.5, 60.0, 65.0, 1.5, nmi_Blocks_stone, 0.20000000298023224);
                var$5.$surface13 = $biomes;
                var$5.$displayName = $biome.$baseBiome.$biomeName;
                rbrl_RealisticBiomeMountainChain_VARIANTS.data[$biome.$biomeID0] = var$5;
                $biome = var$5;
            }
        }
        ju_ArrayList_add($target, $biome);
    }
},
rs_Support_addBiome0 = ($b, $cat) => {
    let var$3;
    rs_Support$BiomeCategory_$callClinit();
    if ($cat !== rs_Support$BiomeCategory_SMALL) {
        rs_Support$BiomePlacement_$callClinit();
        var$3 = rs_Support$BiomePlacement_CORE;
    } else {
        rs_Support$BiomePlacement_$callClinit();
        var$3 = rs_Support$BiomePlacement_SMALL;
    }
    rs_Support_addBiome($b, $cat, var$3);
},
rs_Support_addBiome = ($b, $cat, $placement) => {
    let $$je;
    a: {
        b: {
            c: {
                try {
                    rs_Support$BiomePlacement_$callClinit();
                    if ($placement === rs_Support$BiomePlacement_CORE)
                        break c;
                    rs_Support$BiomeCategory_$callClinit();
                    if ($cat === rs_Support$BiomeCategory_SMALL)
                        break c;
                    if ($cat === rs_Support$BiomeCategory_TEST)
                        break c;
                    ju_ArrayList_add(rs_Support_listFor($cat, $placement), $b);
                } catch ($$e) {
                    $$je = $rt_wrapException($$e);
                    if ($$je instanceof jl_Error) {
                        break b;
                    } else {
                        throw $$e;
                    }
                }
                return;
            }
            d: {
                try {
                    switch (jl_Enum_ordinal($cat)) {
                        case 0:
                            break;
                        case 1:
                            ju_ArrayList_add(rs_Support_biomes_cold, $b);
                            break d;
                        case 2:
                            ju_ArrayList_add(rs_Support_biomes_hot, $b);
                            break d;
                        case 3:
                            ju_ArrayList_add(rs_Support_biomes_wet, $b);
                            break d;
                        case 4:
                            ju_ArrayList_add(rs_Support_biomes_small, $b);
                            ju_ArrayList_add(rs_Support_snow.$small0, $b);
                            ju_ArrayList_add(rs_Support_cold.$small0, $b);
                            ju_ArrayList_add(rs_Support_hot.$small0, $b);
                            ju_ArrayList_add(rs_Support_wet.$small0, $b);
                            break d;
                        case 5:
                            ju_ArrayList_add(rs_Support_biomes_test, $b);
                            break d;
                        default:
                            break d;
                    }
                    ju_ArrayList_add(rs_Support_biomes_snow, $b);
                    break d;
                } catch ($$e) {
                    $$je = $rt_wrapException($$e);
                    if ($$je instanceof jl_Error) {
                        break b;
                    } else {
                        throw $$e;
                    }
                }
            }
            break a;
        }
        otcic_JsConsolePrintStream_println(jl_System_out(), $rt_s(57));
    }
},
rs_Support_listFor = ($category, $placement) => {
    let $lists;
    rs_Support$BiomeCategory_$callClinit();
    $lists = $category === rs_Support$BiomeCategory_SNOW ? rs_Support_snow : $category === rs_Support$BiomeCategory_COLD ? rs_Support_cold : $category !== rs_Support$BiomeCategory_WET ? rs_Support_hot : rs_Support_wet;
    a: {
        rs_Support$BiomePlacement_$callClinit();
        if ($placement === rs_Support$BiomePlacement_BORDER) {
            $category = $lists.$border0;
            break a;
        }
        if ($placement === rs_Support$BiomePlacement_COLD_BORDER) {
            $category = $lists.$coldBorder;
            break a;
        }
        if ($placement === rs_Support$BiomePlacement_HOT_BORDER) {
            $category = $lists.$hotBorder;
            break a;
        }
        if ($placement === rs_Support$BiomePlacement_VERY_COLD_BORDER) {
            $category = $lists.$veryColdBorder;
            break a;
        }
        if ($placement === rs_Support$BiomePlacement_VERY_HOT_BORDER) {
            $category = $lists.$veryHotBorder;
            break a;
        }
        if ($placement === rs_Support$BiomePlacement_LITTORAL) {
            $category = $lists.$littoral;
            break a;
        }
        if ($placement === rs_Support$BiomePlacement_SMALL) {
            $category = $lists.$small0;
            break a;
        }
        if ($placement === rs_Support$BiomePlacement_ISLAND) {
            $category = $lists.$island;
            break a;
        }
        if ($placement === rs_Support$BiomePlacement_SMALL_ISLAND) {
            $category = $lists.$smallIsland;
            break a;
        }
        if ($placement !== rs_Support$BiomePlacement_LARGE_ISLAND) {
            $category = $lists.$core;
            break a;
        }
        $category = $lists.$largeIsland;
    }
    return $category;
};
function rbr_RealisticBiomeBase() {
    let a = this; jl_Object.call(a);
    a.$biomeID0 = 0;
    a.$subID = 0;
    a.$baseBiome = null;
    a.$beachBiome = null;
    a.$riverBiome = null;
    a.$displayName = null;
}
let rbr_RealisticBiomeBase_biomeList = null,
rbr_RealisticBiomeBase_nextBiomeID = 0,
rbr_RealisticBiomeBase_test = null,
rbr_RealisticBiomeBase_river = null,
rbr_RealisticBiomeBase_ocean = null,
rbr_RealisticBiomeBase_coast = null,
rbr_RealisticBiomeBase_polar = null,
rbr_RealisticBiomeBase_snowHills = null,
rbr_RealisticBiomeBase_snowRivers = null,
rbr_RealisticBiomeBase_snowLakes = null,
rbr_RealisticBiomeBase_redwoodSnow = null,
rbr_RealisticBiomeBase_tundraHills = null,
rbr_RealisticBiomeBase_tundraPlains = null,
rbr_RealisticBiomeBase_taigaHills = null,
rbr_RealisticBiomeBase_taigaPlains = null,
rbr_RealisticBiomeBase_redwood = null,
rbr_RealisticBiomeBase_darkRedwood = null,
rbr_RealisticBiomeBase_darkRedwoodPlains = null,
rbr_RealisticBiomeBase_woodhills = null,
rbr_RealisticBiomeBase_woodmountains = null,
rbr_RealisticBiomeBase_duneValleyForest = null,
rbr_RealisticBiomeBase_savanna = null,
rbr_RealisticBiomeBase_savannaForest = null,
rbr_RealisticBiomeBase_savannaDunes = null,
rbr_RealisticBiomeBase_stoneMountains = null,
rbr_RealisticBiomeBase_stoneMountainsCactus = null,
rbr_RealisticBiomeBase_hotForest = null,
rbr_RealisticBiomeBase_hotRedwood = null,
rbr_RealisticBiomeBase_canyonForest = null,
rbr_RealisticBiomeBase_mesaPlains = null,
rbr_RealisticBiomeBase_desert = null,
rbr_RealisticBiomeBase_desertMountains = null,
rbr_RealisticBiomeBase_duneValley = null,
rbr_RealisticBiomeBase_oasis = null,
rbr_RealisticBiomeBase_redDesertMountains = null,
rbr_RealisticBiomeBase_redDesertOasis = null,
rbr_RealisticBiomeBase_canyon = null,
rbr_RealisticBiomeBase_mesa = null,
rbr_RealisticBiomeBase_hotPlainsCanyonIsland = null,
rbr_RealisticBiomeBase_rainForestHigh = null,
rbr_RealisticBiomeBase_jungleHills = null,
rbr_RealisticBiomeBase_jungleCanyon = null,
rbr_RealisticBiomeBase_redwoodJungle = null,
rbr_RealisticBiomeBase_coastIce = null,
rbr_RealisticBiomeBase_coastColdSlope = null,
rbr_RealisticBiomeBase_coastColdCliff = null,
rbr_RealisticBiomeBase_coastDunes = null,
rbr_RealisticBiomeBase_coastMangrove = null,
rbr_RealisticBiomeBase_coastOasis = null,
rbr_RealisticBiomeBase_islandTropical = null;
let rbr_RealisticBiomeBase_$callClinit = () => {
    rbr_RealisticBiomeBase_$callClinit = $rt_eraseClinit(rbr_RealisticBiomeBase);
    rbr_RealisticBiomeBase__clinit_();
},
rbr_RealisticBiomeBase__init_0 = ($this, $sub, $biome) => {
    rbr_RealisticBiomeBase_$callClinit();
    rbr_RealisticBiomeBase__init_($this, $sub, $biome, rbr_RealisticBiomeBase_coastIce, ra_RWGBiomes_baseRiverTemperate);
},
rbr_RealisticBiomeBase__init_2 = (var_0, var_1) => {
    let var_2 = new rbr_RealisticBiomeBase();
    rbr_RealisticBiomeBase__init_0(var_2, var_0, var_1);
    return var_2;
},
rbr_RealisticBiomeBase__init_ = ($this, $sub, $biome, $coast, $river) => {
    let var$5;
    rbr_RealisticBiomeBase_$callClinit();
    var$5 = rbr_RealisticBiomeBase_nextBiomeID;
    $this.$biomeID0 = var$5;
    rbr_RealisticBiomeBase_biomeList.data[var$5] = $this;
    rbr_RealisticBiomeBase_nextBiomeID = var$5 + 1 | 0;
    $this.$subID = $sub;
    $this.$baseBiome = $biome;
    $this.$beachBiome = $coast;
    $this.$riverBiome = $river;
},
rbr_RealisticBiomeBase__init_1 = (var_0, var_1, var_2, var_3) => {
    let var_4 = new rbr_RealisticBiomeBase();
    rbr_RealisticBiomeBase__init_(var_4, var_0, var_1, var_2, var_3);
    return var_4;
},
rbr_RealisticBiomeBase_getBiome = $id => {
    rbr_RealisticBiomeBase_$callClinit();
    return rbr_RealisticBiomeBase_biomeList.data[$id];
},
rbr_RealisticBiomeBase_setDisplayName = ($this, $displayName) => {
    $this.$displayName = $displayName;
    return $this;
},
rbr_RealisticBiomeBase_generateMapGen = ($this, $blocks, $metadata, $seed, $world, $cmr, $mapRand, $chunkX, $chunkY, $perlin, $cell, $noise) => {
    let $l, $l1, $baseX, var$15, var$16, var$17, $baseY;
    aw_JavaRandom_setSeed($mapRand, $seed.$value1);
    $l = Long_add(Long_mul(Long_div(aw_JavaRandom_nextLong($mapRand), Long_fromInt(2)), Long_fromInt(2)), Long_fromInt(1));
    $l1 = Long_add(Long_mul(Long_div(aw_JavaRandom_nextLong($mapRand), Long_fromInt(2)), Long_fromInt(2)), Long_fromInt(1));
    $baseX = $chunkX - 5 | 0;
    var$15 = $chunkX + 5 | 0;
    var$16 = $chunkY - 5 | 0;
    var$17 = $chunkY + 5 | 0;
    while ($baseX <= var$15) {
        $baseY = var$16;
        while ($baseY <= var$17) {
            aw_JavaRandom_setSeed($mapRand, Long_xor(Long_add(Long_mul(Long_fromInt($baseX), $l), Long_mul(Long_fromInt($baseY), $l1)), $seed.$value1));
            $this.$rMapGen($blocks, $metadata, $world, $cmr, $mapRand, $baseX, $baseY, $chunkX, $chunkY, $perlin, $cell, $noise);
            $baseY = $baseY + 1 | 0;
        }
        $baseX = $baseX + 1 | 0;
    }
},
rbr_RealisticBiomeBase_rMapGen = ($this, $blocks, $metadata, $world, $cmr, $mapRand, $chunkX, $chunkY, $baseX, $baseY, $perlin, $cell, $noise) => {
    return;
},
rbr_RealisticBiomeBase_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river, $continent) => {
    return $this.$rNoise($perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbr_RealisticBiomeBase_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    let $k, $b;
    $k = 255;
    $j = (($y * 16 | 0) + $x | 0) * 256 | 0;
    while ($k > (-1)) {
        $metadata = $blocks.data;
        $i = $j + $k | 0;
        $b = $metadata[$i];
        nmi_Blocks_$callClinit();
        if ($b === nmi_Blocks_air)
            $depth = (-1);
        else if ($b === nmi_Blocks_stone) {
            $depth = $depth + 1 | 0;
            if ($depth) {
                if ($depth < 6)
                    $metadata[$i] = nmi_Blocks_dirt;
            } else if ($k >= 62)
                $metadata[$i] = nmi_Blocks_grass;
            else
                $metadata[$i] = nmi_Blocks_dirt;
        }
        $k = $k + (-1) | 0;
    }
},
rbr_RealisticBiomeBase__clinit_ = () => {
    let var$1, var$2, var$3, var$4;
    rbr_RealisticBiomeBase_biomeList = $rt_createArray(rbr_RealisticBiomeBase, 256);
    rbr_RealisticBiomeBase_nextBiomeID = 0;
    var$1 = new rbrl_RealisticBiomeTest;
    rbr_RealisticBiomeBase__init_0(var$1, 0, ra_RWGBiomes_baseColdForest);
    var$2 = new rs_SurfaceMountainSnow;
    nmi_Blocks_$callClinit();
    rs_SurfaceMountainSnow__init_0(var$2, nmi_Blocks_grass, nmi_Blocks_dirt, 1, nmi_Blocks_sand, 0.20000000298023224);
    var$1.$surface8 = var$2;
    rbr_RealisticBiomeBase_test = var$1;
    var$1 = new rbrl_RealisticBiomeTestRiver;
    rbr_RealisticBiomeBase__init_0(var$1, 0, ra_RWGBiomes_baseHotPlains);
    var$1.$celltest = ru_CellNoise__init_(Long_ZERO, 0);
    var$1.$terrain38 = rt_TerrainHilly__init_(230.0, 120.0, 0.0);
    var$1.$surface40 = rs_SurfaceMountainStoneMix1__init_0(nmi_Blocks_grass, nmi_Blocks_dirt, 0, null, 0.0, 1.5, 60.0, 65.0, 1.5, nmi_Blocks_stone, 0.07999999821186066);
    rbr_RealisticBiomeBase_river = var$1;
    var$1 = new rbro_RealisticBiomeOceanTest;
    rbr_RealisticBiomeBase__init_0(var$1, 0, ra_RWGBiomes_baseOceanTemperate);
    rbr_RealisticBiomeBase_ocean = var$1;
    var$1 = new rbrc_RealisticBiomeCoastTest;
    rbr_RealisticBiomeBase__init_0(var$1, 0, ra_RWGBiomes_baseRiverOasis);
    rbr_RealisticBiomeBase_coast = var$1;
    var$1 = new rbrl_RealisticBiomePolar;
    rbr_RealisticBiomeBase__init_(var$1, 0, ra_RWGBiomes_baseSnowDesert, rbr_RealisticBiomeBase_coastIce, ra_RWGBiomes_baseRiverIce);
    var$1.$terrain37 = new rt_TerrainPolar;
    var$3 = new rs_SurfacePolar;
    var$4 = nmi_Blocks_snow;
    rs_SurfaceBase__init_(var$3, var$4, var$4);
    var$1.$surface27 = var$3;
    rbr_RealisticBiomeBase_polar = var$1;
    var$1 = new rbrl_RealisticBiomeSnowHills;
    rbr_RealisticBiomeBase__init_(var$1, 0, ra_RWGBiomes_baseSnowForest, rbr_RealisticBiomeBase_coastIce, ra_RWGBiomes_baseRiverIce);
    var$1.$terrain12 = new rt_TerrainMountainSpikes;
    var$1.$surface20 = rs_SurfaceMountainSnow__init_(nmi_Blocks_grass, nmi_Blocks_dirt, 0, null, 0.20000000298023224);
    rbr_RealisticBiomeBase_snowHills = var$1;
    var$1 = new rbrl_RealisticBiomeSnowRivers;
    rbr_RealisticBiomeBase__init_(var$1, 0, ra_RWGBiomes_baseSnowForest, rbr_RealisticBiomeBase_coastIce, ra_RWGBiomes_baseRiverIce);
    var$1.$terrain23 = new rt_TerrainMountainRiver;
    var$1.$surface14 = rs_SurfaceMountainSnow__init_(nmi_Blocks_grass, nmi_Blocks_dirt, 1, nmi_Blocks_sand, 0.20000000298023224);
    rbr_RealisticBiomeBase_snowRivers = var$1;
    var$1 = new rbrl_RealisticBiomeSnowLakes;
    rbr_RealisticBiomeBase__init_(var$1, 0, ra_RWGBiomes_baseSnowForest, rbr_RealisticBiomeBase_coastIce, ra_RWGBiomes_baseRiverIce);
    var$1.$terrain0 = new rt_TerrainFlatLakes;
    var$1.$surface16 = rs_SurfaceMountainSnow__init_(nmi_Blocks_grass, nmi_Blocks_dirt, 1, nmi_Blocks_sand, 0.20000000298023224);
    rbr_RealisticBiomeBase_snowLakes = var$1;
    var$1 = new rbrl_RealisticBiomeRedwoodSnow;
    rbr_RealisticBiomeBase__init_(var$1, 0, ra_RWGBiomes_baseSnowForest, rbr_RealisticBiomeBase_coastIce, ra_RWGBiomes_baseRiverIce);
    var$1.$terrain13 = rt_TerrainHilly__init_(230.0, 120.0, 90.0);
    var$1.$surface3 = rs_SurfaceMountainSnow__init_(nmi_Blocks_grass, nmi_Blocks_dirt, 1, nmi_Blocks_sand, 0.20000000298023224);
    rbr_RealisticBiomeBase_redwoodSnow = var$1;
    rbr_RealisticBiomeBase_tundraHills = rbrl_RealisticBiomeTundraHills__init_();
    rbr_RealisticBiomeBase_tundraPlains = rbrl_RealisticBiomeTundraPlains__init_0();
    rbr_RealisticBiomeBase_taigaHills = rbrl_RealisticBiomeTaigaHills__init_0();
    rbr_RealisticBiomeBase_taigaPlains = rbrl_RealisticBiomeTaigaPlains__init_();
    rbr_RealisticBiomeBase_redwood = rbrl_RealisticBiomeRedwood__init_();
    rbr_RealisticBiomeBase_darkRedwood = rbrf_RealisticBiomeDarkRedwood__init_();
    rbr_RealisticBiomeBase_darkRedwoodPlains = rbrf_RealisticBiomeDarkRedwoodPlains__init_();
    rbr_RealisticBiomeBase_woodhills = rbrf_RealisticBiomeWoodHills__init_0();
    rbr_RealisticBiomeBase_woodmountains = rbrf_RealisticBiomeWoodMountains__init_();
    rbr_RealisticBiomeBase_duneValleyForest = rbrs_RealisticBiomeDuneValleyForest__init_0();
    rbr_RealisticBiomeBase_savanna = rbrs_RealisticBiomeSavanna__init_0();
    rbr_RealisticBiomeBase_savannaForest = rbrs_RealisticBiomeSavannaForest__init_();
    rbr_RealisticBiomeBase_savannaDunes = rbrs_RealisticBiomeSavannaDunes__init_0();
    rbr_RealisticBiomeBase_stoneMountains = rbrs_RealisticBiomeStoneMountains__init_0();
    rbr_RealisticBiomeBase_stoneMountainsCactus = rbrs_RealisticBiomeStoneMountainsCactus__init_0();
    rbr_RealisticBiomeBase_hotForest = rbrs_RealisticBiomeHotForest__init_0();
    rbr_RealisticBiomeBase_hotRedwood = rbrl_RealisticBiomeHotRedwood__init_0();
    rbr_RealisticBiomeBase_canyonForest = rbrs_RealisticBiomeCanyonForest__init_0();
    rbr_RealisticBiomeBase_mesaPlains = rbrs_RealisticBiomeMesaPlains__init_0();
    rbr_RealisticBiomeBase_desert = rbrd_RealisticBiomeDesert__init_0();
    rbr_RealisticBiomeBase_desertMountains = rbrd_RealisticBiomeDesertMountains__init_();
    rbr_RealisticBiomeBase_duneValley = rbrd_RealisticBiomeDuneValley__init_();
    rbr_RealisticBiomeBase_oasis = rbrd_RealisticBiomeOasis__init_0();
    rbr_RealisticBiomeBase_redDesertMountains = rbrr_RealisticBiomeRedDesertMountains__init_0();
    rbr_RealisticBiomeBase_redDesertOasis = rbrr_RealisticBiomeRedOasis__init_();
    rbr_RealisticBiomeBase_canyon = rbrr_RealisticBiomeCanyon__init_();
    rbr_RealisticBiomeBase_mesa = rbrr_RealisticBiomeMesa__init_0();
    var$1 = rbrr_RealisticBiomeCanyon__init_();
    var$1.$displayName = $rt_s(58);
    rbr_RealisticBiomeBase_hotPlainsCanyonIsland = var$1;
    rbr_RealisticBiomeBase_rainForestHigh = rbrl_RealisticBiomeHighRainforest__init_();
    rbr_RealisticBiomeBase_jungleHills = rbrl_RealisticBiomeJungleHills__init_0();
    rbr_RealisticBiomeBase_jungleCanyon = rbrl_RealisticBiomeJungleCanyon__init_();
    rbr_RealisticBiomeBase_redwoodJungle = rbrl_RealisticBiomeRedwoodJungle__init_0();
    rbr_RealisticBiomeBase_coastIce = rbrc_RealisticBiomeCoastIce__init_0();
    rbr_RealisticBiomeBase_coastColdSlope = rbrc_RealisticBiomeCoastColdSlope__init_0();
    rbr_RealisticBiomeBase_coastColdCliff = rbrc_RealisticBiomeCoastColdCliff__init_();
    rbr_RealisticBiomeBase_coastDunes = rbrc_RealisticBiomeCoastDunes__init_();
    rbr_RealisticBiomeBase_coastMangrove = rbrc_RealisticBiomeCoastMangrove__init_();
    rbr_RealisticBiomeBase_coastOasis = rbrc_RealisticBiomeCoastOasis__init_();
    rbr_RealisticBiomeBase_islandTropical = rbro_RealisticBiomeIslandTropical__init_();
};
function nmwb_BiomeGenBase() {
    let a = this; jl_Object.call(a);
    a.$biomeID = 0;
    a.$biomeName = null;
    a.$temperature = 0.0;
    a.$topBlock = null;
    a.$fillerBlock = null;
}
let nmwb_BiomeGenBase_registry = null,
nmwb_BiomeGenBase_ocean = null,
nmwb_BiomeGenBase_plains = null,
nmwb_BiomeGenBase_desert = null,
nmwb_BiomeGenBase_forest = null,
nmwb_BiomeGenBase_taiga = null,
nmwb_BiomeGenBase_swampland = null,
nmwb_BiomeGenBase_river = null,
nmwb_BiomeGenBase_icePlains = null,
nmwb_BiomeGenBase_mushroomIsland = null,
nmwb_BiomeGenBase_mushroomIslandShore = null,
nmwb_BiomeGenBase_beach = null,
nmwb_BiomeGenBase_deepOcean = null,
nmwb_BiomeGenBase_sunflower = null,
nmwb_BiomeGenBase_spikes = null,
nmwb_BiomeGenBase_eerie = null,
nmwb_BiomeGenBase_eldritch = null,
nmwb_BiomeGenBase_magical = null,
nmwb_BiomeGenBase_tainted = null,
nmwb_BiomeGenBase_$callClinit = () => {
    nmwb_BiomeGenBase_$callClinit = $rt_eraseClinit(nmwb_BiomeGenBase);
    nmwb_BiomeGenBase__clinit_();
},
nmwb_BiomeGenBase__init_0 = ($this, $id, $name) => {
    nmwb_BiomeGenBase_$callClinit();
    $this.$biomeID = $id;
    $this.$biomeName = $name;
    $this.$temperature = aw_BiomeTemperatures_get($id);
    nmwb_BiomeGenBase_registry.data[$id] = $this;
    $this.$topBlock = aw_BiomeSurfaces_top($id);
    $this.$fillerBlock = aw_BiomeSurfaces_filler($id);
},
nmwb_BiomeGenBase__init_ = (var_0, var_1) => {
    let var_2 = new nmwb_BiomeGenBase();
    nmwb_BiomeGenBase__init_0(var_2, var_0, var_1);
    return var_2;
},
nmwb_BiomeGenBase_getBiome = $id => {
    nmwb_BiomeGenBase_$callClinit();
    return nmwb_BiomeGenBase_registry.data[$id];
},
nmwb_BiomeGenBase__clinit_ = () => {
    nmwb_BiomeGenBase_registry = $rt_createArray(nmwb_BiomeGenBase, 65536);
    nmwb_BiomeGenBase_ocean = nmwb_BiomeGenBase__init_(0, $rt_s(59));
    nmwb_BiomeGenBase_plains = nmwb_BiomeGenBase__init_(1, $rt_s(60));
    nmwb_BiomeGenBase_desert = nmwb_BiomeGenBase__init_(2, $rt_s(61));
    nmwb_BiomeGenBase_forest = nmwb_BiomeGenBase__init_(4, $rt_s(62));
    nmwb_BiomeGenBase_taiga = nmwb_BiomeGenBase__init_(5, $rt_s(63));
    nmwb_BiomeGenBase_swampland = nmwb_BiomeGenBase__init_(6, $rt_s(64));
    nmwb_BiomeGenBase_river = nmwb_BiomeGenBase__init_(7, $rt_s(65));
    nmwb_BiomeGenBase_icePlains = nmwb_BiomeGenBase__init_(12, $rt_s(66));
    nmwb_BiomeGenBase_mushroomIsland = nmwb_BiomeGenBase__init_(14, $rt_s(67));
    nmwb_BiomeGenBase_mushroomIslandShore = nmwb_BiomeGenBase__init_(15, $rt_s(68));
    nmwb_BiomeGenBase_beach = nmwb_BiomeGenBase__init_(16, $rt_s(69));
    nmwb_BiomeGenBase_deepOcean = nmwb_BiomeGenBase__init_(24, $rt_s(70));
    nmwb_BiomeGenBase_sunflower = nmwb_BiomeGenBase__init_(129, $rt_s(71));
    nmwb_BiomeGenBase_spikes = nmwb_BiomeGenBase__init_(140, $rt_s(72));
    nmwb_BiomeGenBase_eerie = nmwb_BiomeGenBase__init_(190, $rt_s(73));
    nmwb_BiomeGenBase_eldritch = nmwb_BiomeGenBase__init_(191, $rt_s(74));
    nmwb_BiomeGenBase_magical = nmwb_BiomeGenBase__init_(192, $rt_s(56));
    nmwb_BiomeGenBase_tainted = nmwb_BiomeGenBase__init_(193, $rt_s(55));
},
ju_List = $rt_classWithoutFields(0);
function ju_AbstractList() {
    ju_AbstractCollection.call(this);
    this.$modCount0 = 0;
}
let ju_AbstractList_iterator = $this => {
    let var$1;
    var$1 = new ju_AbstractList$1;
    var$1.$this$00 = $this;
    var$1.$modCount4 = $this.$modCount0;
    var$1.$size2 = $this.$size();
    var$1.$removeIndex = (-1);
    return var$1;
},
ju_RandomAccess = $rt_classWithoutFields(0);
function ju_ArrayList() {
    let a = this; ju_AbstractList.call(a);
    a.$array = null;
    a.$size0 = 0;
}
let ju_ArrayList__init_3 = $this => {
    ju_ArrayList__init_0($this, 10);
},
ju_ArrayList__init_ = () => {
    let var_0 = new ju_ArrayList();
    ju_ArrayList__init_3(var_0);
    return var_0;
},
ju_ArrayList__init_0 = ($this, $initialCapacity) => {
    let var$2;
    if ($initialCapacity >= 0) {
        $this.$array = $rt_createArray(jl_Object, $initialCapacity);
        return;
    }
    var$2 = new jl_IllegalArgumentException;
    jl_Exception__init_(var$2);
    $rt_throw(var$2);
},
ju_ArrayList__init_4 = var_0 => {
    let var_1 = new ju_ArrayList();
    ju_ArrayList__init_0(var_1, var_0);
    return var_1;
},
ju_ArrayList__init_1 = ($this, $c) => {
    let $iter, $i, var$4, var$5;
    ju_ArrayList__init_0($this, $c.$size());
    $iter = ju_AbstractList_iterator($c);
    $i = 0;
    while (true) {
        var$4 = $this.$array.data;
        var$5 = var$4.length;
        if ($i >= var$5)
            break;
        var$4[$i] = ju_AbstractList$1_next($iter);
        $i = $i + 1 | 0;
    }
    $this.$size0 = var$5;
},
ju_ArrayList__init_2 = var_0 => {
    let var_1 = new ju_ArrayList();
    ju_ArrayList__init_1(var_1, var_0);
    return var_1;
},
ju_ArrayList_get = ($this, $index) => {
    ju_ArrayList_checkIndex($this, $index);
    return $this.$array.data[$index];
},
ju_ArrayList_size = $this => {
    return $this.$size0;
},
ju_ArrayList_add = ($this, $element) => {
    let var$2, var$3, var$4, var$5;
    var$2 = $this.$size0 + 1 | 0;
    var$3 = $this.$array.data.length;
    if (var$3 < var$2) {
        var$2 = var$3 >= 1073741823 ? 2147483647 : jl_Math_max0(var$2, jl_Math_max0(var$3 * 2 | 0, 5));
        $this.$array = ju_Arrays_copyOf($this.$array, var$2);
    }
    var$4 = $this.$array.data;
    var$5 = $this.$size0;
    $this.$size0 = var$5 + 1 | 0;
    var$4[var$5] = $element;
    $this.$modCount0 = $this.$modCount0 + 1 | 0;
    return 1;
},
ju_ArrayList_clear = $this => {
    ju_Arrays_fill1($this.$array, 0, $this.$size0, null);
    $this.$size0 = 0;
    $this.$modCount0 = $this.$modCount0 + 1 | 0;
},
ju_ArrayList_checkIndex = ($this, $index) => {
    let var$2;
    if ($index >= 0 && $index < $this.$size0)
        return;
    var$2 = new jl_IndexOutOfBoundsException;
    jl_Exception__init_(var$2);
    $rt_throw(var$2);
},
ju_Arrays = $rt_classWithoutFields(),
ju_Arrays_copyOf = ($original, $newLength) => {
    let var$3, $result, $sz, $i;
    var$3 = $original.data;
    $result = jlr_Array_newInstance(jl_Class_getComponentType(jl_Object_getClass($original)), $newLength);
    $sz = jl_Math_min($newLength, var$3.length);
    $i = 0;
    while ($i < $sz) {
        $result.data[$i] = var$3[$i];
        $i = $i + 1 | 0;
    }
    return $result;
},
ju_Arrays_toString = $a => {
    let $sb, $i, var$4;
    if ($a === null)
        return $rt_s(2);
    $sb = jl_StringBuilder__init_();
    jl_StringBuilder_append($sb, $rt_s(18));
    $i = 0;
    while (true) {
        var$4 = $a.data;
        if ($i >= var$4.length)
            break;
        if ($i > 0)
            jl_StringBuilder_append($sb, $rt_s(75));
        jl_StringBuilder_append0($sb, var$4[$i]);
        $i = $i + 1 | 0;
    }
    jl_StringBuilder_append($sb, $rt_s(24));
    return jl_AbstractStringBuilder_toString($sb);
},
ju_Arrays_fill2 = ($a, $val) => {
    let var$3, var$4, var$5, var$6;
    $a = $a.data;
    var$3 = 0;
    var$4 = $a.length;
    if (var$3 > var$4) {
        var$5 = new jl_IllegalArgumentException;
        jl_Exception__init_(var$5);
        $rt_throw(var$5);
    }
    while (var$3 < var$4) {
        var$6 = var$3 + 1 | 0;
        $a[var$3] = $val;
        var$3 = var$6;
    }
},
ju_Arrays_fill0 = ($a, $val) => {
    let var$3, var$4, var$5, var$6;
    $a = $a.data;
    var$3 = 0;
    var$4 = $a.length;
    if (var$3 > var$4) {
        var$5 = new jl_IllegalArgumentException;
        jl_Exception__init_(var$5);
        $rt_throw(var$5);
    }
    while (var$3 < var$4) {
        var$6 = var$3 + 1 | 0;
        $a[var$3] = $val;
        var$3 = var$6;
    }
},
ju_Arrays_fill1 = ($a, $fromIndex, $toIndex, $val) => {
    let var$5, var$6;
    if ($fromIndex > $toIndex) {
        $val = new jl_IllegalArgumentException;
        jl_Exception__init_($val);
        $rt_throw($val);
    }
    while ($fromIndex < $toIndex) {
        var$5 = $a.data;
        var$6 = $fromIndex + 1 | 0;
        var$5[$fromIndex] = $val;
        $fromIndex = var$6;
    }
},
ju_Arrays_fill = ($a, $val) => {
    ju_Arrays_fill1($a, 0, $a.data.length, $val);
},
ju_Arrays_hashCode = $a => {
    let $hash, $i, var$4, var$5;
    if ($a === null)
        return 0;
    $hash = 1;
    $i = 0;
    while (true) {
        var$4 = $a.data;
        if ($i >= var$4.length)
            break;
        $hash = 31 * $hash | 0;
        var$5 = var$4[$i];
        jl_Byte_$callClinit();
        $hash = $hash + var$5 | 0;
        $i = $i + 1 | 0;
    }
    return $hash;
},
ju_Arrays_asList = $a => {
    let var$2;
    ju_Objects_requireNonNull($a);
    var$2 = new ju_Arrays$ArrayAsList;
    var$2.$array1 = $a;
    return var$2;
};
function ru_ContinentalNoise() {
    let a = this; jl_Object.call(a);
    a.$mapLast = null;
    a.$mapLattice = null;
    a.$mapColumns = null;
    a.$seed2 = Long_ZERO;
    a.$points = null;
    a.$islands = null;
    a.$continentVolcanoes = null;
    a.$continentLavaCaves = null;
    a.$continentTaintedLand = null;
    a.$minimumContinentWidth = 0.0;
    a.$continentWidthRange = 0.0;
    a.$maximumIslandWidth = 0.0;
    a.$minimumIslandWidth = 0.0;
    a.$islandWidthRange = 0.0;
    a.$voronoiRadius = 0.0;
    a.$continentDilation = 0.0;
    a.$warpX = null;
    a.$warpY = null;
    a.$warpScale = 0.0;
    a.$warpStrength = 0.0;
    a.$offsetX = 0.0;
    a.$offsetY = 0.0;
    a.$samples0 = null;
    a.$landformSamples = null;
    a.$islandCenterSamples = null;
    a.$continentVolcanoSamples = null;
    a.$continentLavaCaveSamples = null;
    a.$continentTaintedLandSamples = null;
    a.$volcanoCenterSamples = null;
    a.$lavaCaveCenterSamples = null;
    a.$taintedLandCenterSamples = null;
}
let ru_ContinentalNoise__init_0 = ($this, $seed) => {
    let var$2, $maximumContinentWidth, var$4, $averageContinentWidth, var$6, var$7, var$8, var$9, var$10, $origin, var$12;
    $this.$mapLattice = $rt_createArray(ru_ContinentalNoise$LandformSample, 8192);
    $this.$mapColumns = $rt_createArray(ru_ContinentalNoise$LandformSample, 4096);
    var$2 = new ru_ContinentalNoise$1;
    var$2.$this$02 = $this;
    jl_ThreadLocal__init_(var$2);
    $this.$samples0 = var$2;
    var$2 = new ru_ContinentalNoise$2;
    var$2.$this$010 = $this;
    jl_ThreadLocal__init_(var$2);
    $this.$landformSamples = var$2;
    var$2 = new ru_ContinentalNoise$3;
    var$2.$this$09 = $this;
    jl_ThreadLocal__init_(var$2);
    $this.$islandCenterSamples = var$2;
    var$2 = new ru_ContinentalNoise$4;
    var$2.$this$05 = $this;
    jl_ThreadLocal__init_(var$2);
    $this.$continentVolcanoSamples = var$2;
    var$2 = new ru_ContinentalNoise$5;
    var$2.$this$012 = $this;
    jl_ThreadLocal__init_(var$2);
    $this.$continentLavaCaveSamples = var$2;
    var$2 = new ru_ContinentalNoise$6;
    var$2.$this$07 = $this;
    jl_ThreadLocal__init_(var$2);
    $this.$continentTaintedLandSamples = var$2;
    var$2 = new ru_ContinentalNoise$7;
    var$2.$this$06 = $this;
    jl_ThreadLocal__init_(var$2);
    $this.$volcanoCenterSamples = var$2;
    var$2 = new ru_ContinentalNoise$8;
    var$2.$this$03 = $this;
    jl_ThreadLocal__init_(var$2);
    $this.$lavaCaveCenterSamples = var$2;
    var$2 = new ru_ContinentalNoise$9;
    var$2.$this$014 = $this;
    jl_ThreadLocal__init_(var$2);
    $this.$taintedLandCenterSamples = var$2;
    $this.$seed2 = $seed;
    rc_ContinentalConfig_$callClinit();
    $this.$minimumContinentWidth = jl_Math_min0(rc_ContinentalConfig_minimumContinentWidth, rc_ContinentalConfig_maximumContinentWidth);
    $maximumContinentWidth = jl_Math_max(rc_ContinentalConfig_minimumContinentWidth, rc_ContinentalConfig_maximumContinentWidth);
    $this.$minimumIslandWidth = jl_Math_min0(rc_ContinentalConfig_minimumIslandWidth, rc_ContinentalConfig_maximumIslandWidth);
    var$4 = jl_Math_max(rc_ContinentalConfig_minimumIslandWidth, rc_ContinentalConfig_maximumIslandWidth);
    $this.$maximumIslandWidth = var$4;
    $this.$islandWidthRange = var$4 - $this.$minimumIslandWidth;
    var$4 = $this.$minimumContinentWidth;
    $this.$continentWidthRange = $maximumContinentWidth - var$4;
    $averageContinentWidth = (var$4 + $maximumContinentWidth) * 0.5 + rc_ContinentalConfig_averageOceanWidth;
    $this.$voronoiRadius = $averageContinentWidth;
    var$6 = rc_ContinentalConfig_minimumOceanWidth;
    var$7 = rc_ContinentalConfig_maximumOceanFraction;
    if (var$7 >= 1.0)
        var$4 = 0.0;
    else {
        var$4 = jl_Math_min1($averageContinentWidth, var$4);
        $averageContinentWidth = jl_Math_min1($averageContinentWidth, $maximumContinentWidth);
        var$8 = (var$4 + $averageContinentWidth) * 0.5;
        var$4 = (var$4 * var$4 + var$4 * $averageContinentWidth + $averageContinentWidth * $averageContinentWidth) / 3.0;
        $averageContinentWidth = $maximumContinentWidth * 2.0 + var$6;
        var$6 = 1.0 - var$7;
        $averageContinentWidth = jl_Math_min1(1.0, var$6 * (0.75 + 0.46 * var$6)) * $averageContinentWidth * $averageContinentWidth / 1.82;
        var$4 = $averageContinentWidth <= var$4 ? 0.0 : jl_Math_sqrt(var$8 * var$8 + $averageContinentWidth - var$4) - var$8;
    }
    $this.$continentDilation = var$4;
    $this.$warpScale = 3600.0;
    $this.$warpStrength = 1800.0;
    $this.$warpX = ru_PerlinNoise__init_(Long_xor($seed, (2611923443488327891n)));
    $this.$warpY = ru_PerlinNoise__init_(Long_xor($seed, (1376283091369227076n)));
    var$2 = ru_PoissonPointNoise__init_($seed, $maximumContinentWidth * 2.0 + rc_ContinentalConfig_minimumOceanWidth, 8);
    $this.$points = var$2;
    var$9 = new ru_IslandPointNoise;
    var$10 = Long_xor($seed, (-6626703657320631856n));
    var$4 = rc_ContinentalConfig_minimumIslandWidth;
    $averageContinentWidth = rc_ContinentalConfig_maximumIslandWidth;
    var$6 = rc_ContinentalConfig_minimumOceanWidth;
    var$7 = rc_ContinentalConfig_islandPlacementChance;
    var$9.$candidates = gtmh_TLongObjectHashMap__init_();
    var$9.$regions0 = gtmh_TLongObjectHashMap__init_();
    var$9.$point0 = $rt_createDoubleArray(2);
    var$9.$nearestContinent0 = $rt_createDoubleArray(5);
    var$9.$seed5 = var$10;
    var$9.$continents0 = var$2;
    var$9.$maximumContinentWidth = $maximumContinentWidth;
    var$9.$minimumIslandWidth0 = jl_Math_min1(var$4, $averageContinentWidth);
    var$4 = jl_Math_max1(var$4, $averageContinentWidth);
    var$9.$maximumIslandWidth0 = var$4;
    var$9.$islandWidthRange0 = var$4 - var$9.$minimumIslandWidth0;
    var$9.$minimumOceanWidth = var$6;
    var$9.$placementChance = var$7;
    var$9.$islandSearchCells = (jl_Math_ceil(var$4 / var$2.$cellSize) | 0) + 1 | 0;
    var$9.$neighbourCells0 = (jl_Math_ceil((var$9.$maximumIslandWidth0 * 2.0 + var$6) / var$2.$cellSize) | 0) + 1 | 0;
    $this.$islands = var$9;
    $this.$continentVolcanoes = ru_ContinentLandmarkNoise__init_($seed, Long_xor($seed, (589684135938649225n)), $this.$points, $this.$minimumContinentWidth, $maximumContinentWidth, $this.$voronoiRadius, rc_ContinentalConfig_averageLandmarksPerTypeAndContinent, 160.0);
    $this.$continentLavaCaves = ru_ContinentLandmarkNoise__init_($seed, Long_xor($seed, (7640891576956012809n)), $this.$points, $this.$minimumContinentWidth, $maximumContinentWidth, $this.$voronoiRadius, rc_ContinentalConfig_averageLandmarksPerTypeAndContinent, 320.0);
    $this.$continentTaintedLand = ru_ContinentLandmarkNoise__init_($seed, Long_xor($seed, (4354685564936845355n)), $this.$points, $this.$minimumContinentWidth, $maximumContinentWidth, $this.$voronoiRadius, rc_ContinentalConfig_averageTaintedLandPerContinent, 75.0);
    $origin = $rt_createDoubleArray(5);
    var$12 = $origin.data;
    ru_PoissonPointNoise_sample($this.$points, 0.0, 0.0, $origin);
    $this.$offsetX = var$12[3];
    $this.$offsetY = var$12[4];
},
ru_ContinentalNoise__init_ = var_0 => {
    let var_1 = new ru_ContinentalNoise();
    ru_ContinentalNoise__init_0(var_1, var_0);
    return var_1;
},
ru_ContinentalNoise_getIslandCenter = ($this, $seedX, $seedZ) => {
    let $center, var$4, $warpedX, var$6, $centerX, var$8, $centerZ, $iteration, $noiseX, $noiseZ, var$13, var$14, var$15, var$16, var$17, var$18, var$19, var$20, $warpedZ;
    $center = jl_ThreadLocal_get($this.$islandCenterSamples);
    var$4 = $center.data;
    $warpedX = var$4[0];
    var$6 = $seedX;
    if ($warpedX === var$6 && var$4[1] === $seedZ)
        return $center;
    $centerX = var$6 - $this.$offsetX;
    var$8 = $seedZ;
    $centerZ = var$8 - $this.$offsetY;
    $iteration = 0;
    while ($iteration < 12) {
        $warpedX = $this.$warpScale;
        $noiseX = $centerX / $warpedX;
        $noiseZ = $centerZ / $warpedX;
        var$13 = $this.$warpX;
        var$14 = $noiseX;
        var$15 = Math.fround(var$14);
        var$16 = $noiseZ;
        var$17 = Math.fround(var$16);
        var$18 = $centerX + ru_PerlinNoise_noise2(var$13, var$15, var$17) * $this.$warpStrength;
        var$13 = $this.$warpX;
        var$19 = $noiseX * 2.0;
        var$15 = Math.fround(var$19);
        var$20 = $noiseZ * 2.0;
        var$17 = Math.fround(var$20);
        $warpedX = var$18 + ru_PerlinNoise_noise2(var$13, var$15, var$17) * $this.$warpStrength + $this.$offsetX;
        var$13 = $this.$warpY;
        var$15 = Math.fround(var$14);
        var$17 = Math.fround(var$16);
        $noiseX = $centerZ + ru_PerlinNoise_noise2(var$13, var$15, var$17) * $this.$warpStrength;
        var$13 = $this.$warpY;
        var$15 = Math.fround(var$19);
        var$17 = Math.fround(var$20);
        $warpedZ = $noiseX + ru_PerlinNoise_noise2(var$13, var$15, var$17) * $this.$warpStrength + $this.$offsetY;
        $centerX = $centerX - ($warpedX - var$6) * 0.5;
        $centerZ = $centerZ - ($warpedZ - var$8) * 0.5;
        $iteration = $iteration + 1 | 0;
    }
    var$4[0] = var$6;
    var$4[1] = var$8;
    var$4[2] = $centerX;
    var$4[3] = $centerZ;
    return $center;
},
ru_ContinentalNoise_sampleLandform = ($this, $x, $y) => {
    let $result, $lattice, $cache, $index, $sample, var$8, var$9, $localX, $noiseX, var$12, $noiseY, var$14, var$15, var$16, var$17, var$18, $localZ, var$20, var$21, $warpedX, $warpedY, $continent, $volcano, $taintedLand, $lavaCave, $island;
    $result = $this.$mapLast;
    if ($result !== null && ru_ContinentalNoise$LandformSample_access$600($result) && ru_ContinentalNoise$LandformSample_access$700($this.$mapLast) == $x && ru_ContinentalNoise$LandformSample_access$800($this.$mapLast) == $y)
        return $this.$mapLast;
    $lattice = ($x | $y) & 7 ? 0 : 1;
    $cache = !$lattice ? $this.$mapColumns : $this.$mapLattice;
    $index = !$lattice ? $x & 63 | ($y & 63) << 6 : $x >> 3 & 127 | ($y >> 3 & 63) << 7;
    $cache = $cache.data;
    $result = $cache[$index];
    if ($result !== null && ru_ContinentalNoise$LandformSample_access$600($result) && ru_ContinentalNoise$LandformSample_access$700($result) == $x && ru_ContinentalNoise$LandformSample_access$800($result) == $y) {
        $this.$mapLast = $result;
        return $result;
    }
    if ($result === null) {
        $result = ru_ContinentalNoise$LandformSample__init_(null);
        $cache[$index] = $result;
    }
    $this.$mapLast = $result;
    $sample = jl_ThreadLocal_get($this.$samples0);
    var$8 = $sample.data;
    var$9 = $x;
    $localX = $this.$warpScale;
    $noiseX = var$9 / $localX;
    var$12 = $y;
    $noiseY = var$12 / $localX;
    var$14 = $this.$warpX;
    var$15 = $noiseX;
    var$16 = Math.fround(var$15);
    var$17 = $noiseY;
    var$18 = Math.fround(var$17);
    $localZ = var$9 + ru_PerlinNoise_noise2(var$14, var$16, var$18) * $this.$warpStrength;
    var$14 = $this.$warpX;
    var$16 = $noiseX * 2.0;
    var$20 = Math.fround(var$16);
    var$18 = $noiseY * 2.0;
    var$21 = Math.fround(var$18);
    $warpedX = $localZ + ru_PerlinNoise_noise2(var$14, var$20, var$21) * $this.$warpStrength;
    var$14 = $this.$warpY;
    var$15 = Math.fround(var$15);
    var$17 = Math.fround(var$17);
    $localX = var$12 + ru_PerlinNoise_noise2(var$14, var$15, var$17) * $this.$warpStrength;
    var$14 = $this.$warpY;
    var$15 = Math.fround(var$16);
    var$17 = Math.fround(var$18);
    $warpedY = $localX + ru_PerlinNoise_noise2(var$14, var$15, var$17) * $this.$warpStrength;
    ru_PoissonPointNoise_sample($this.$points, $warpedX + $this.$offsetX, $warpedY + $this.$offsetY, $sample);
    $continent = ru_ContinentalNoise_continentField($this, var$8[0], var$8[1] | 0, var$8[2] | 0);
    ru_ContinentalNoise$LandformSample_access$702($result, $x);
    ru_ContinentalNoise$LandformSample_access$802($result, $y);
    ru_ContinentalNoise$LandformSample_access$602($result, 1);
    ru_ContinentalNoise$LandformSample_access$202($result, 0);
    ru_ContinentalNoise$LandformSample_access$302($result, 0.0);
    ru_ContinentalNoise$LandformSample_access$402($result, 0);
    ru_ContinentalNoise$LandformSample_access$502($result, 0);
    ru_ContinentalNoise$LandformSample_access$902($result, 0.0);
    ru_ContinentalNoise$LandformSample_access$1002($result, 0.0);
    ru_ContinentalNoise$LandformSample_access$1102($result, 0);
    ru_ContinentalNoise$LandformSample_access$1202($result, 0);
    ru_ContinentalNoise$LandformSample_access$1302($result, (-9223372036854775808n));
    ru_ContinentalNoise$LandformSample_access$1402($result, 0.0);
    ru_ContinentalNoise$LandformSample_access$1502($result, 0.0);
    ru_ContinentalNoise$LandformSample_access$1602($result, 0);
    ru_ContinentalNoise$LandformSample_access$1702($result, (-9223372036854775808n));
    ru_ContinentalNoise$LandformSample_access$1802($result, 0.0);
    ru_ContinentalNoise$LandformSample_access$1902($result, 0.0);
    ru_ContinentalNoise$LandformSample_access$2002($result, 0.0);
    ru_ContinentalNoise$LandformSample_access$2102($result, 0.0);
    ru_ContinentalNoise$LandformSample_access$2202($result, 0);
    $y = $rt_compare_less($continent, 0.0);
    if ($y >= 0) {
        rc_ContinentalConfig_$callClinit();
        if (rc_ContinentalConfig_averageLandmarksPerTypeAndContinent > 0.0) {
            $volcano = jl_ThreadLocal_get($this.$continentVolcanoSamples);
            $cache = $volcano.data;
            ru_ContinentLandmarkNoise_sample($this.$continentVolcanoes, $warpedX + $this.$offsetX, $warpedY + $this.$offsetY, $volcano);
            if (isFinite($cache[0]) ? 1 : 0) {
                $taintedLand = (ru_ContinentalNoise_getVolcanoCenter($this, $cache[1], $cache[2])).data;
                $localX = var$9 - $taintedLand[2];
                $localZ = var$12 - $taintedLand[3];
                if ($localX * $localX + $localZ * $localZ <= 25600.0) {
                    ru_ContinentalNoise$LandformSample_access$1102($result, 1);
                    ru_ContinentalNoise$LandformSample_access$1302($result, ru_ContinentLandmarkNoise_candidateKey(Long_xor($this.$seed2, (589684135938649225n)), $cache[3] | 0, $cache[4] | 0, $cache[5] | 0));
                    ru_ContinentalNoise$LandformSample_access$1402($result, $taintedLand[2]);
                    ru_ContinentalNoise$LandformSample_access$1502($result, $taintedLand[3]);
                    ru_ContinentalNoise$LandformSample_access$902($result, Math.fround($localX));
                    ru_ContinentalNoise$LandformSample_access$1002($result, Math.fround($localZ));
                }
            }
            $lavaCave = jl_ThreadLocal_get($this.$continentLavaCaveSamples);
            $cache = $lavaCave.data;
            ru_ContinentLandmarkNoise_sample($this.$continentLavaCaves, $warpedX + $this.$offsetX, $warpedY + $this.$offsetY, $lavaCave);
            if (isFinite($cache[0]) ? 1 : 0) {
                $taintedLand = (ru_ContinentalNoise_getLandmarkCenter($this, $cache[1], $cache[2], jl_ThreadLocal_get($this.$lavaCaveCenterSamples))).data;
                $localX = var$9 - $taintedLand[2];
                $localZ = var$12 - $taintedLand[3];
                if ($localX * $localX + $localZ * $localZ <= 102400.0) {
                    ru_ContinentalNoise$LandformSample_access$1602($result, 1);
                    ru_ContinentalNoise$LandformSample_access$1702($result, ru_ContinentLandmarkNoise_candidateKey(Long_xor($this.$seed2, (7640891576956012809n)), $cache[3] | 0, $cache[4] | 0, $cache[5] | 0));
                    ru_ContinentalNoise$LandformSample_access$1802($result, $taintedLand[2]);
                    ru_ContinentalNoise$LandformSample_access$1902($result, $taintedLand[3]);
                    ru_ContinentalNoise$LandformSample_access$2002($result, Math.fround($localX));
                    ru_ContinentalNoise$LandformSample_access$2102($result, Math.fround($localZ));
                }
            }
        }
    }
    if ($y >= 0) {
        rc_ContinentalConfig_$callClinit();
        if (rc_ContinentalConfig_perContinentTaintedLand && rc_ContinentalConfig_averageTaintedLandPerContinent > 0.0) {
            $taintedLand = jl_ThreadLocal_get($this.$continentTaintedLandSamples);
            $cache = $taintedLand.data;
            ru_ContinentLandmarkNoise_sample($this.$continentTaintedLand, $warpedX + $this.$offsetX, $warpedY + $this.$offsetY, $taintedLand);
            if (isFinite($cache[0]) ? 1 : 0) {
                $cache = (ru_ContinentalNoise_getLandmarkCenter($this, $cache[1], $cache[2], jl_ThreadLocal_get($this.$taintedLandCenterSamples))).data;
                $localX = var$9 - $cache[2];
                $localZ = var$12 - $cache[3];
                ru_ContinentalNoise$LandformSample_access$2202($result, !($localX * $localX + $localZ * $localZ <= 5625.0) ? 0 : 1);
            }
        }
    }
    if ($continent >= $this.$maximumIslandWidth) {
        ru_ContinentalNoise$LandformSample_access$102($result, Math.fround($continent));
        return $result;
    }
    ru_IslandPointNoise_sample($this.$islands, $warpedX + $this.$offsetX, $warpedY + $this.$offsetY, $sample);
    $island = var$8[0];
    ru_ContinentalNoise$LandformSample_access$102($result, Math.fround(jl_Math_max1($continent, $island)));
    ru_ContinentalNoise$LandformSample_access$202($result, $island >= 0.0 && $island > $continent ? 1 : 0);
    if (ru_ContinentalNoise$LandformSample_access$200($result)) {
        a: {
            ru_ContinentalNoise$LandformSample_access$302($result, var$8[1]);
            ru_ContinentalNoise$LandformSample_access$402($result, Long_lo((jl_Math_round0(var$8[2]))));
            ru_ContinentalNoise$LandformSample_access$502($result, Long_lo((jl_Math_round0(var$8[3]))));
            $cache = (ru_ContinentalNoise_getIslandCenter($this, ru_ContinentalNoise$LandformSample_access$400($result), ru_ContinentalNoise$LandformSample_access$500($result))).data;
            ru_ContinentalNoise$LandformSample_access$902($result, Math.fround(var$9 - $cache[2]));
            ru_ContinentalNoise$LandformSample_access$1002($result, Math.fround(var$12 - $cache[3]));
            if (ru_ContinentalNoise_getIslandSizeTier($this, ru_ContinentalNoise$LandformSample_access$300($result)) == 1) {
                $localX = ru_ContinentalNoise_random01($this, ru_ContinentalNoise$LandformSample_access$400($result), ru_ContinentalNoise$LandformSample_access$500($result), 17);
                rc_ContinentalConfig_$callClinit();
                if ($localX < rc_ContinentalConfig_largeIslandVolcanoChance) {
                    $x = 1;
                    break a;
                }
            }
            $x = 0;
        }
        ru_ContinentalNoise$LandformSample_access$1102($result, $x);
        if (ru_ContinentalNoise$LandformSample_access$1100($result)) {
            ru_ContinentalNoise$LandformSample_access$1202($result, 1);
            ru_ContinentalNoise$LandformSample_access$1302($result, Long_or(Long_shl(Long_fromInt(ru_ContinentalNoise$LandformSample_access$400($result)), 32), Long_and(Long_fromInt(ru_ContinentalNoise$LandformSample_access$500($result)), (4294967295n))));
            ru_ContinentalNoise$LandformSample_access$1402($result, $cache[2]);
            ru_ContinentalNoise$LandformSample_access$1502($result, $cache[3]);
        }
    }
    return $result;
},
ru_ContinentalNoise_continentField = ($this, $distance, $cellX, $cellY) => {
    let $width;
    $width = $this.$minimumContinentWidth + ru_ContinentalNoise_random01($this, $cellX, $cellY, 0) * $this.$continentWidthRange;
    return jl_Math_min1($this.$voronoiRadius, $width) + $this.$continentDilation - $distance;
},
ru_ContinentalNoise_getIslandSizeTier = ($this, $width) => {
    let var$2;
    var$2 = $this.$islandWidthRange;
    return !((var$2 === 0.0 ? 0.0 : ($width - $this.$minimumIslandWidth) / var$2) < 0.5) ? 1 : 0;
},
ru_ContinentalNoise_getVolcanoVicinityCoordinates = ($this, $x, $y) => {
    return ru_ContinentalNoise_getVolcanoCoordinates($this, $x, $y, 160.0);
},
ru_ContinentalNoise_getVolcanoCoordinates = ($this, $x, $y, $radius) => {
    let $sample, var$5, var$6;
    $sample = ru_ContinentalNoise_sampleLandform($this, $x, $y);
    if ($sample.$volcano) {
        var$5 = $sample.$islandLocalX;
        var$6 = Math.fround(var$5 * var$5);
        var$5 = $sample.$islandLocalZ;
        if (!(Math.fround(var$6 + Math.fround(var$5 * var$5)) > $radius * $radius))
            return Long_or(Long_shl(Long_fromInt($rt_floatToRawIntBits($sample.$islandLocalX)), 32), Long_and(Long_fromInt($rt_floatToRawIntBits($sample.$islandLocalZ)), (4294967295n)));
    }
    return (-9223372036854775808n);
},
ru_ContinentalNoise_unpackVolcanoX = $coordinates => {
    return $rt_intBitsToFloat(Long_hi($coordinates));
},
ru_ContinentalNoise_unpackVolcanoY = $coordinates => {
    return $rt_intBitsToFloat(Long_lo($coordinates));
},
ru_ContinentalNoise_getVolcanoSeedKey = ($this, $x, $y) => {
    return (ru_ContinentalNoise_sampleLandform($this, $x, $y)).$volcanoKey;
},
ru_ContinentalNoise_isIslandVolcano = ($this, $x, $y) => {
    let $sample;
    $sample = ru_ContinentalNoise_sampleLandform($this, $x, $y);
    return $sample.$volcano && $sample.$volcanoIsland ? 1 : 0;
},
ru_ContinentalNoise_getVolcanoCenterCoordinates = ($this, $x, $y) => {
    let $sample;
    $sample = ru_ContinentalNoise_sampleLandform($this, $x, $y);
    if (!$sample.$volcano)
        return (-9223372036854775808n);
    return Long_or(Long_shl(jl_Math_round0($sample.$volcanoCenterX), 32), Long_and(jl_Math_round0($sample.$volcanoCenterZ), (4294967295n)));
},
ru_ContinentalNoise_getLavaCaveCenterCoordinates = ($this, $x, $y) => {
    let $sample;
    $sample = ru_ContinentalNoise_sampleLandform($this, $x, $y);
    if (!$sample.$lavaCave)
        return (-9223372036854775808n);
    return Long_or(Long_shl(jl_Math_round0($sample.$lavaCaveCenterX), 32), Long_and(jl_Math_round0($sample.$lavaCaveCenterZ), (4294967295n)));
},
ru_ContinentalNoise_getVolcanoCenter = ($this, $seedX, $seedZ) => {
    return ru_ContinentalNoise_getLandmarkCenter($this, $seedX, $seedZ, jl_ThreadLocal_get($this.$volcanoCenterSamples));
},
ru_ContinentalNoise_getLandmarkCenter = ($this, $seedX, $seedZ, $center) => {
    let var$4, $centerX, $centerZ, $iteration, $noiseZ, $noiseX, var$10, var$11, var$12, var$13, var$14, $warpedX, var$16, var$17, var$18, $warpedZ;
    var$4 = $center.data;
    if (var$4[0] === $seedX && var$4[1] === $seedZ)
        return $center;
    $centerX = $seedX - $this.$offsetX;
    $centerZ = $seedZ - $this.$offsetY;
    $iteration = 0;
    while ($iteration < 12) {
        $noiseZ = $this.$warpScale;
        $noiseX = $centerX / $noiseZ;
        $noiseZ = $centerZ / $noiseZ;
        var$10 = $this.$warpX;
        var$11 = $noiseX;
        var$12 = Math.fround(var$11);
        var$13 = $noiseZ;
        var$14 = Math.fround(var$13);
        $warpedX = $centerX + ru_PerlinNoise_noise2(var$10, var$12, var$14) * $this.$warpStrength;
        var$16 = $this.$warpX;
        var$17 = $noiseX * 2.0;
        var$12 = Math.fround(var$17);
        var$18 = $noiseZ * 2.0;
        var$14 = Math.fround(var$18);
        $warpedX = $warpedX + ru_PerlinNoise_noise2(var$16, var$12, var$14) * $this.$warpStrength + $this.$offsetX;
        var$16 = $this.$warpY;
        var$11 = Math.fround(var$11);
        var$12 = Math.fround(var$13);
        $noiseZ = $centerZ + ru_PerlinNoise_noise2(var$16, var$11, var$12) * $this.$warpStrength;
        var$16 = $this.$warpY;
        var$11 = Math.fround(var$17);
        var$12 = Math.fround(var$18);
        $warpedZ = $noiseZ + ru_PerlinNoise_noise2(var$16, var$11, var$12) * $this.$warpStrength + $this.$offsetY;
        $centerX = $centerX - ($warpedX - $seedX) * 0.5;
        $centerZ = $centerZ - ($warpedZ - $seedZ) * 0.5;
        $iteration = $iteration + 1 | 0;
    }
    var$4[0] = $seedX;
    var$4[1] = $seedZ;
    var$4[2] = $centerX;
    var$4[3] = $centerZ;
    return $center;
},
ru_ContinentalNoise_random01 = ($this, $cellX, $cellY, $salt) => {
    let $value;
    $value = Long_xor(Long_xor(Long_xor($this.$seed2, Long_mul(Long_fromInt($cellX), (341873128712n))), Long_mul(Long_fromInt($cellY), (132897987541n))), Long_mul(Long_fromInt($salt), Long_fromInt(42317861)));
    $value = Long_mul(Long_xor($value, Long_shru($value, 33)), (-49064778989728563n));
    $value = Long_mul(Long_xor($value, Long_shru($value, 33)), (-4265267296055464877n));
    return Long_toNumber(Long_shru(Long_xor($value, Long_shru($value, 33)), 11)) * 1.1102230246251565E-16;
},
ru_ContinentalNoise_dungeonGeometry$exported$0 = var$1 => {
    let var$2, var$3, var$4, var$5, var$6;
    var$1 = var$1;
    var$2 = $rt_createDoubleArray(7).data;
    var$2[0] = var$1.$offsetX;
    var$2[1] = var$1.$offsetY;
    var$2[2] = var$1.$warpScale;
    var$2[3] = var$1.$warpStrength;
    var$3 = var$1.$points;
    var$2[4] = var$3.$cellSize;
    var$2[5] = var$3.$rounds;
    var$2[6] = var$1.$continentLavaCaves.$selectionChance;
    var$4 = var$2.length;
    var$1 = new Float64Array(var$4);
    var$5 = 0;
    while (var$5 < var$4) {
        var$6 = var$2[var$5];
        var$1[var$5] = var$6;
        var$5 = var$5 + 1 | 0;
    }
    return var$1;
},
ru_ContinentalNoise_dungeonWarpZ$exported$1 = (var$1, var$2, var$3) => {
    let var$4, var$5;
    var$4 = var$2;
    var$5 = var$3;
    return ru_PerlinNoise_noise2(var$1.$warpY, var$4, var$5);
},
ru_ContinentalNoise_dungeonSeeds$exported$2 = var$1 => {
    let var$2, var$3, var$4, var$5;
    var$1 = var$1;
    var$2 = $rt_createArray(jl_String, 2).data;
    var$2[0] = jl_Long_toString(var$1.$points.$seed3);
    var$2[1] = jl_Long_toString(var$1.$continentLavaCaves.$selectionSeed);
    var$3 = var$2.length;
    var$1 = new Array(var$3);
    var$4 = 0;
    while (var$4 < var$3) {
        var$5 = $rt_ustr(var$2[var$4]);
        var$1[var$4] = var$5;
        var$4 = var$4 + 1 | 0;
    }
    return var$1;
},
ru_ContinentalNoise_dungeonWarpX$exported$3 = (var$1, var$2, var$3) => {
    let var$4, var$5;
    var$4 = var$2;
    var$5 = var$3;
    return ru_PerlinNoise_noise2(var$1.$warpX, var$4, var$5);
},
jl_Math = $rt_classWithoutFields(),
jl_Math_sin = var$1 => {
    return Math.sin(var$1);
},
jl_Math_log = var$1 => {
    return Math.log(var$1);
},
jl_Math_sqrt = var$1 => {
    return Math.sqrt(var$1);
},
jl_Math_ceil = var$1 => {
    return Math.ceil(var$1);
},
jl_Math_floor = var$1 => {
    return Math.floor(var$1);
},
jl_Math_pow = (var$1, $y) => {
    return jl_Math_powImpl(var$1, $y);
},
jl_Math_powImpl = (var$1, var$2) => {
    return Math.pow(var$1, var$2);
},
jl_Math_round = var$1 => {
    return var$1 + jl_Math_sign(var$1) * 0.5 | 0;
},
jl_Math_round0 = $a => {
    return Long_fromNumber($a + jl_Math_sign0($a) * 0.5);
},
jl_Math_floorDiv = ($a, $b) => {
    let $div;
    $div = $a / $b | 0;
    if (($a ^ $b) < 0 && $rt_imul($div, $b) != $a)
        $div = $div - 1 | 0;
    return $div;
},
jl_Math_floorMod = ($a, $b) => {
    let $mod;
    $mod = $a % $b | 0;
    if (($a ^ $b) < 0 && $mod)
        $mod = $mod + $b | 0;
    return $mod;
},
jl_Math_min = ($a, $b) => {
    if ($a < $b)
        $b = $a;
    return $b;
},
jl_Math_max0 = ($a, $b) => {
    if ($a > $b)
        $b = $a;
    return $b;
},
jl_Math_minImpl0 = (var$1, var$2) => {
    return Math.min(var$1, var$2);
},
jl_Math_min1 = (var$1, var$2) => {
    return jl_Math_minImpl0(var$1, var$2);
},
jl_Math_maxImpl0 = (var$1, var$2) => {
    return Math.max(var$1, var$2);
},
jl_Math_max1 = (var$1, var$2) => {
    return jl_Math_maxImpl0(var$1, var$2);
},
jl_Math_minImpl = (var$1, var$2) => {
    return Math.min(var$1, var$2);
},
jl_Math_min0 = (var$1, var$2) => {
    return jl_Math_minImpl(var$1, var$2);
},
jl_Math_maxImpl = (var$1, var$2) => {
    return Math.max(var$1, var$2);
},
jl_Math_max = (var$1, var$2) => {
    return jl_Math_maxImpl(var$1, var$2);
},
jl_Math_abs0 = $n => {
    if ($n < 0)
        $n =  -$n | 0;
    return $n;
},
jl_Math_absImpl = var$1 => {
    return Math.abs(var$1);
},
jl_Math_abs = var$1 => {
    return jl_Math_absImpl(var$1);
},
jl_Math_absImpl0 = var$1 => {
    return Math.abs(var$1);
},
jl_Math_abs1 = var$1 => {
    return jl_Math_absImpl0(var$1);
},
jl_Math_sign0 = var$1 => {
    return Math.sign(var$1);
},
jl_Math_sign = var$1 => {
    return Math.sign(var$1);
};
let jl_IllegalStateException = $rt_classWithoutFields(jl_RuntimeException),
jl_IllegalStateException__init_0 = ($this, var$1) => {
    jl_RuntimeException__init_($this, var$1);
},
jl_IllegalStateException__init_ = var_0 => {
    let var_1 = new jl_IllegalStateException();
    jl_IllegalStateException__init_0(var_1, var_0);
    return var_1;
},
aw_RiverLandmark = $rt_classWithoutFields(),
aw_RiverLandmark_find = ($manager, $x, $z) => {
    let var$4, var$5;
    a: {
        var$4 = rs_RiverJunctionLandmark_findPeak($manager, $x, $z);
        if (var$4 !== null) {
            var$5 = var$4.data;
            if (rs_RiverJunctionLandmark_canHost($manager, var$5[0], var$5[1]))
                break a;
        }
        var$4 = null;
    }
    return var$4;
};
function jl_Float() {
    jl_Number.call(this);
    this.$value4 = 0.0;
}
let jl_Float_TYPE = null,
jl_Float_$callClinit = () => {
    jl_Float_$callClinit = $rt_eraseClinit(jl_Float);
    jl_Float__clinit_();
},
jl_Float_valueOf = $d => {
    let var$2;
    jl_Float_$callClinit();
    var$2 = new jl_Float;
    var$2.$value4 = $d;
    return var$2;
},
jl_Float_equals = ($this, $other) => {
    let var$2, var$3, var$4;
    if ($this === $other)
        return 1;
    a: {
        if ($other instanceof jl_Float) {
            var$2 = $this.$value4;
            var$3 = $other.$value4;
            jl_Float_$callClinit();
            if (var$2 !== var$2 ? (var$3 === var$3 ? 0 : 1) : $rt_floatToRawIntBits(var$2) != $rt_floatToRawIntBits(var$3) ? 0 : 1) {
                var$4 = 1;
                break a;
            }
        }
        var$4 = 0;
    }
    return var$4;
},
jl_Float_floatToIntBits = $value => {
    jl_Float_$callClinit();
    if (isNaN($value) ? 1 : 0)
        return 2143289344;
    return $rt_floatToRawIntBits($value);
},
jl_Float__clinit_ = () => {
    jl_Float_TYPE = $rt_cls($rt_floatcls);
},
jur_RandomGenerator = $rt_classWithoutFields(0),
jur_RandomGenerator_nextInt = ($this, $bound) => {
    let var$2, $mask, var$4, $res;
    if ($bound <= 0) {
        var$2 = new jl_IllegalArgumentException;
        jl_Exception__init_(var$2);
        $rt_throw(var$2);
    }
    jl_Integer_$callClinit();
    $mask = (($bound & ((-2147483648) >>> jl_Integer_numberOfLeadingZeros($bound) | 0)) << 1) - 1 | 0;
    var$2 = $this;
    while (true) {
        var$4 = Long_and(Long_add(Long_mul(var$2.$seed4, (25214903917n)), Long_fromInt(11)), (281474976710655n));
        var$2.$seed4 = var$4;
        $res = Long_lo(Long_shr(var$4, 16)) & $mask;
        if ($res < $bound)
            break;
    }
    return $res;
};
function ju_Random() {
    jl_Object.call(this);
    this.$seed4 = Long_ZERO;
}
let ju_Random__init_0 = ($this, $seed) => {
    $this.$seed4 = Long_and(Long_xor($seed, (25214903917n)), (281474976710655n));
},
ju_Random__init_ = var_0 => {
    let var_1 = new ju_Random();
    ju_Random__init_0(var_1, var_0);
    return var_1;
};
function jl_Long() {
    jl_Number.call(this);
    this.$value1 = Long_ZERO;
}
let jl_Long_TYPE = null,
jl_Long_$callClinit = () => {
    jl_Long_$callClinit = $rt_eraseClinit(jl_Long);
    jl_Long__clinit_();
},
jl_Long_valueOf = $value => {
    let var$2;
    jl_Long_$callClinit();
    var$2 = new jl_Long;
    var$2.$value1 = $value;
    return var$2;
},
jl_Long_parseLongImpl = ($s, $beginIndex, $endIndex, $radix) => {
    let $negative, $digit, $value, var$8, $maxValue, var$10, var$11, var$12;
    jl_Long_$callClinit();
    if ($radix >= 2 && $radix <= 36) {
        if ($beginIndex == $endIndex) {
            $s = new jl_NumberFormatException;
            jl_RuntimeException__init_($s, $rt_s(76));
            $rt_throw($s);
        }
        a: {
            $negative = 0;
            $s = $s;
            switch (jl_String_charAt($s, $beginIndex)) {
                case 43:
                    $digit = $beginIndex + 1 | 0;
                    break a;
                case 45:
                    $negative = 1;
                    $digit = $beginIndex + 1 | 0;
                    break a;
                default:
            }
            $digit = $beginIndex;
        }
        $value = Long_ZERO;
        var$8 = Long_fromInt($radix);
        $maxValue = Long_add(Long_fromInt(1), Long_div((9223372036854775807n), var$8));
        if ($digit == $endIndex) {
            $s = new jl_NumberFormatException;
            jl_Exception__init_($s);
            $rt_throw($s);
        }
        while ($digit < $endIndex) {
            var$10 = $digit + 1 | 0;
            $digit = jl_String_charAt($s, $digit);
            $digit = $digit >= 48 && $digit <= 57 ? $digit - 48 | 0 : $digit >= 97 && $digit <= 122 ? ($digit - 97 | 0) + 10 | 0 : $digit >= 65 && $digit <= 90 ? ($digit - 65 | 0) + 10 | 0 : (-1);
            if ($digit < 0) {
                var$11 = new jl_NumberFormatException;
                $s = jl_String_valueOf(jl_String_subSequence($s, $beginIndex, $endIndex));
                var$12 = jl_StringBuilder__init_();
                jl_StringBuilder_append1(jl_StringBuilder_append1(var$12, $rt_s(77)), $s);
                jl_RuntimeException__init_(var$11, jl_AbstractStringBuilder_toString(var$12));
                $rt_throw(var$11);
            }
            if ($digit >= $radix) {
                var$11 = new jl_NumberFormatException;
                $s = jl_String_valueOf(jl_String_subSequence($s, $beginIndex, $endIndex));
                var$12 = jl_StringBuilder__init_();
                jl_StringBuilder_append1(jl_StringBuilder_append1(jl_StringBuilder_append0(jl_StringBuilder_append1(var$12, $rt_s(78)), $radix), $rt_s(79)), $s);
                jl_RuntimeException__init_(var$11, jl_AbstractStringBuilder_toString(var$12));
                $rt_throw(var$11);
            }
            if (Long_gt($value, $maxValue)) {
                $s = new jl_NumberFormatException;
                jl_RuntimeException__init_($s, $rt_s(80));
                $rt_throw($s);
            }
            $value = Long_add(Long_mul(var$8, $value), Long_fromInt($digit));
            if (Long_lt($value, Long_ZERO)) {
                if (var$10 == $endIndex && Long_eq($value, (-9223372036854775808n)) && $negative)
                    return (-9223372036854775808n);
                var$11 = new jl_NumberFormatException;
                $s = jl_String_valueOf(jl_String_subSequence($s, $beginIndex, $endIndex));
                var$12 = jl_StringBuilder__init_();
                jl_StringBuilder_append1(jl_StringBuilder_append1(var$12, $rt_s(81)), $s);
                jl_RuntimeException__init_(var$11, jl_AbstractStringBuilder_toString(var$12));
                $rt_throw(var$11);
            }
            $digit = var$10;
        }
        if ($negative)
            $value = Long_neg($value);
        return $value;
    }
    $s = new jl_NumberFormatException;
    var$11 = jl_StringBuilder__init_();
    jl_StringBuilder_append0(jl_StringBuilder_append1(var$11, $rt_s(82)), $radix);
    jl_RuntimeException__init_($s, jl_AbstractStringBuilder_toString(var$11));
    $rt_throw($s);
},
jl_Long_parseLong = $s => {
    jl_Long_$callClinit();
    if ($s !== null)
        return jl_Long_parseLongImpl($s, 0, $s.$nativeString.length, 10);
    $s = new jl_NumberFormatException;
    jl_RuntimeException__init_($s, $rt_s(83));
    $rt_throw($s);
},
jl_Long_toString = $value => {
    let var$2, var$3, var$4, var$5, var$6, var$7, var$8, var$9, var$10, var$11;
    jl_Long_$callClinit();
    var$2 = jl_StringBuilder__init_();
    var$3 = var$2.$length;
    var$4 = var$2;
    var$5 = 1;
    if (Long_lt($value, Long_ZERO)) {
        var$5 = 0;
        $value = Long_neg($value);
    }
    a: {
        if (jl_Long_compareUnsigned($value, Long_fromInt(10)) < 0) {
            if (var$5)
                jl_AbstractStringBuilder_insertSpace(var$4, var$3, var$3 + 1 | 0);
            else {
                jl_AbstractStringBuilder_insertSpace(var$4, var$3, var$3 + 2 | 0);
                var$6 = var$4.$buffer.data;
                var$7 = var$3 + 1 | 0;
                var$6[var$3] = 45;
                var$3 = var$7;
            }
            var$4.$buffer.data[var$3] = jl_Character_forDigit(Long_lo($value), 10);
        } else {
            var$8 = 1;
            var$9 = Long_fromInt(1);
            var$10 = jl_Long_divideUnsigned(Long_fromInt(-1), Long_fromInt(10));
            b: {
                while (true) {
                    var$11 = Long_mul(var$9, Long_fromInt(10));
                    if (jl_Long_compareUnsigned(var$11, $value) > 0) {
                        var$11 = var$9;
                        break b;
                    }
                    var$8 = var$8 + 1 | 0;
                    if (jl_Long_compareUnsigned(var$11, var$10) > 0)
                        break;
                    var$9 = var$11;
                }
            }
            if (!var$5)
                var$8 = var$8 + 1 | 0;
            jl_AbstractStringBuilder_insertSpace(var$4, var$3, var$3 + var$8 | 0);
            if (var$5)
                var$7 = var$3;
            else {
                var$6 = var$4.$buffer.data;
                var$7 = var$3 + 1 | 0;
                var$6[var$3] = 45;
            }
            while (true) {
                if (Long_eq(var$11, Long_ZERO))
                    break a;
                var$6 = var$4.$buffer.data;
                var$3 = var$7 + 1 | 0;
                var$6[var$7] = jl_Character_forDigit(Long_lo((jl_Long_divideUnsigned($value, var$11))), 10);
                $value = jl_Long_remainderUnsigned($value, var$11);
                var$11 = jl_Long_divideUnsigned(var$11, Long_fromInt(10));
                var$7 = var$3;
            }
        }
    }
    return jl_AbstractStringBuilder_toString(var$2);
},
jl_Long_toString0 = $this => {
    return jl_Long_toString($this.$value1);
},
jl_Long_hashCode = $this => {
    let var$1;
    var$1 = $this.$value1;
    jl_Long_$callClinit();
    return Long_lo(var$1) ^ Long_hi(var$1);
},
jl_Long_equals = ($this, $other) => {
    if ($this === $other)
        return 1;
    return $other instanceof jl_Long && Long_eq($other.$value1, $this.$value1) ? 1 : 0;
},
jl_Long_divideUnsigned = (var$1, var$2) => {
    return Long_udiv(var$1, var$2);
},
jl_Long_remainderUnsigned = (var$1, var$2) => {
    return Long_urem(var$1, var$2);
},
jl_Long_compareUnsigned = (var$1, var$2) => {
    return Long_ucompare(var$1, var$2);
},
jl_Long__clinit_ = () => {
    jl_Long_TYPE = $rt_cls($rt_longcls);
},
ju_Map = $rt_classWithoutFields(0),
ju_Map_getOrDefault = ($this, $key, $defaultValue) => {
    let var$3;
    var$3 = $this;
    if (ju_HashMap_containsKey(var$3, $key))
        $defaultValue = ju_HashMap_get(var$3, $key);
    return $defaultValue;
};
function ju_AbstractMap() {
    jl_Object.call(this);
    this.$cachedKeySet = null;
}
function ju_HashMap() {
    let a = this; ju_AbstractMap.call(a);
    a.$elementCount = 0;
    a.$elementData = null;
    a.$modCount = 0;
    a.$loadFactor0 = 0.0;
    a.$threshold = 0;
}
let ju_HashMap_newElementArray = ($this, $s) => {
    return $rt_createArray(ju_HashMap$HashEntry, $s);
},
ju_HashMap__init_1 = $this => {
    ju_HashMap__init_0($this, 16, 0.75);
},
ju_HashMap__init_ = () => {
    let var_0 = new ju_HashMap();
    ju_HashMap__init_1(var_0);
    return var_0;
},
ju_HashMap_calculateCapacity = $x => {
    let var$2;
    if ($x >= 1073741824)
        return 1073741824;
    if (!$x)
        return 16;
    var$2 = $x - 1 | 0;
    $x = var$2 | var$2 >> 1;
    $x = $x | $x >> 2;
    $x = $x | $x >> 4;
    $x = $x | $x >> 8;
    return ($x | $x >> 16) + 1 | 0;
},
ju_HashMap__init_0 = ($this, $capacity, $loadFactor) => {
    let var$3;
    if ($capacity >= 0 && $loadFactor > 0.0) {
        $capacity = ju_HashMap_calculateCapacity($capacity);
        $this.$elementCount = 0;
        $this.$elementData = $this.$newElementArray($capacity);
        $this.$loadFactor0 = $loadFactor;
        ju_HashMap_computeThreshold($this);
        return;
    }
    var$3 = new jl_IllegalArgumentException;
    jl_Exception__init_(var$3);
    $rt_throw(var$3);
},
ju_HashMap__init_2 = (var_0, var_1) => {
    let var_2 = new ju_HashMap();
    ju_HashMap__init_0(var_2, var_0, var_1);
    return var_2;
},
ju_HashMap_clear = $this => {
    if ($this.$elementCount > 0) {
        $this.$elementCount = 0;
        ju_Arrays_fill($this.$elementData, null);
        $this.$modCount = $this.$modCount + 1 | 0;
    }
},
ju_HashMap_computeThreshold = $this => {
    $this.$threshold = $this.$elementData.data.length * $this.$loadFactor0 | 0;
},
ju_HashMap_containsKey = ($this, $key) => {
    return ju_HashMap_entryByKey($this, $key) === null ? 0 : 1;
},
ju_HashMap_get = ($this, $key) => {
    let $m;
    $m = ju_HashMap_entryByKey($this, $key);
    if ($m === null)
        return null;
    return $m.$value;
},
ju_HashMap_entryByKey = ($this, $key) => {
    let $m, $hash;
    if ($key === null)
        $m = ju_HashMap_findNullKeyEntry($this);
    else {
        $hash = $key.$hashCode0();
        $m = ju_HashMap_findNonNullKeyEntry($this, $key, $hash & ($this.$elementData.data.length - 1 | 0), $hash);
    }
    return $m;
},
ju_HashMap_findNonNullKeyEntry = ($this, $key, $index, $keyHash) => {
    let $m, var$5;
    $m = $this.$elementData.data[$index];
    while ($m !== null) {
        if ($m.$origKeyHash == $keyHash) {
            var$5 = $m.$key0;
            if ($key !== var$5 && !$key.$equals(var$5) ? 0 : 1)
                break;
        }
        $m = $m.$next1;
    }
    return $m;
},
ju_HashMap_findNullKeyEntry = $this => {
    let $m;
    $m = $this.$elementData.data[0];
    while ($m !== null && $m.$key0 !== null) {
        $m = $m.$next1;
    }
    return $m;
},
ju_HashMap_put = ($this, $key, $value) => {
    let var$3, var$4, var$5;
    if ($key === null) {
        var$3 = ju_HashMap_findNullKeyEntry($this);
        if (var$3 === null) {
            $this.$modCount = $this.$modCount + 1 | 0;
            var$3 = ju_HashMap_createHashedEntry($this, null, 0, 0);
            var$4 = $this.$elementCount + 1 | 0;
            $this.$elementCount = var$4;
            if (var$4 > $this.$threshold)
                ju_HashMap_rehash($this);
        }
    } else {
        var$4 = jl_Long_hashCode($key);
        var$5 = var$4 & ($this.$elementData.data.length - 1 | 0);
        var$3 = ju_HashMap_findNonNullKeyEntry($this, $key, var$5, var$4);
        if (var$3 === null) {
            $this.$modCount = $this.$modCount + 1 | 0;
            var$3 = ju_HashMap_createHashedEntry($this, $key, var$5, var$4);
            var$4 = $this.$elementCount + 1 | 0;
            $this.$elementCount = var$4;
            if (var$4 > $this.$threshold)
                ju_HashMap_rehash($this);
        }
    }
    $key = var$3.$value;
    var$3.$value = $value;
    return $key;
},
ju_HashMap_createHashedEntry = ($this, $key, $index, $hash) => {
    let $entry, var$5;
    $entry = ju_HashMap$HashEntry__init_0($key, $hash);
    var$5 = $this.$elementData.data;
    $entry.$next1 = var$5[$index];
    var$5[$index] = $entry;
    return $entry;
},
ju_HashMap_rehash0 = ($this, $capacity) => {
    let $length, $newData, $i, var$5, $entry, $index, $next;
    $length = ju_HashMap_calculateCapacity(!$capacity ? 1 : $capacity << 1);
    $newData = $this.$newElementArray($length);
    $i = 0;
    $length = $length - 1 | 0;
    while (true) {
        var$5 = $this.$elementData.data;
        if ($i >= var$5.length)
            break;
        $entry = var$5[$i];
        var$5[$i] = null;
        while ($entry !== null) {
            var$5 = $newData.data;
            $index = $entry.$origKeyHash & $length;
            $next = $entry.$next1;
            $entry.$next1 = var$5[$index];
            var$5[$index] = $entry;
            $entry = $next;
        }
        $i = $i + 1 | 0;
    }
    $this.$elementData = $newData;
    ju_HashMap_computeThreshold($this);
},
ju_HashMap_rehash = $this => {
    ju_HashMap_rehash0($this, $this.$elementData.data.length);
},
ju_HashMap_size = $this => {
    return $this.$elementCount;
},
ju_SequencedMap = $rt_classWithoutFields(0);
function ju_LinkedHashMap() {
    let a = this; ju_HashMap.call(a);
    a.$accessOrder = 0;
    a.$head = null;
    a.$tail = null;
}
let ju_LinkedHashMap__init_ = ($this, $s, $lf, $order) => {
    ju_HashMap__init_0($this, $s, $lf);
    $this.$accessOrder = $order;
    $this.$head = null;
    $this.$tail = null;
},
ju_LinkedHashMap__init_0 = (var_0, var_1, var_2) => {
    let var_3 = new ju_LinkedHashMap();
    ju_LinkedHashMap__init_(var_3, var_0, var_1, var_2);
    return var_3;
},
ju_LinkedHashMap_newElementArray = ($this, $s) => {
    return $rt_createArray(ju_LinkedHashMap$LinkedHashMapEntry, $s);
},
ju_LinkedHashMap_getOrDefault = ($this, $key, $defaultValue) => {
    let $entry, $hash;
    if ($key === null)
        $entry = ju_HashMap_findNullKeyEntry($this);
    else {
        $hash = $key.$hashCode0();
        $entry = ju_HashMap_findNonNullKeyEntry($this, $key, ($hash & 2147483647) % $this.$elementData.data.length | 0, $hash);
    }
    if ($entry === null)
        return $defaultValue;
    if ($this.$accessOrder)
        ju_LinkedHashMap_linkEntry($this, $entry, 0);
    return $entry.$value;
},
ju_LinkedHashMap_get = ($this, $key) => {
    return ju_LinkedHashMap_getOrDefault($this, $key, null);
},
ju_LinkedHashMap_put = ($this, $key, $value) => {
    let var$3, $oldSize, $existing;
    var$3 = $this;
    $oldSize = var$3.$elementCount;
    $existing = ju_LinkedHashMap_putImpl($this, $key, $value, 0, $this.$accessOrder);
    if (var$3.$elementCount != $oldSize && $this.$removeEldestEntry($this.$head))
        ju_LinkedHashMap_removeLinkedEntry($this, $this.$head);
    return $existing;
},
ju_LinkedHashMap_putImpl = ($this, $key, $value, $first, $forceMotion) => {
    let $hash, var$6, $index, $entry, $existing, var$10;
    if (!$this.$elementCount) {
        $this.$head = null;
        $this.$tail = null;
    }
    $hash = $key !== null ? $key.$hashCode0() : 0;
    var$6 = $hash & 2147483647;
    $index = var$6 % $this.$elementData.data.length | 0;
    $entry = $key === null ? ju_HashMap_findNullKeyEntry($this) : ju_HashMap_findNonNullKeyEntry($this, $key, $index, $hash);
    if ($entry === null) {
        $this.$modCount = $this.$modCount + 1 | 0;
        $forceMotion = $this.$elementCount + 1 | 0;
        $this.$elementCount = $forceMotion;
        if ($forceMotion > $this.$threshold) {
            ju_HashMap_rehash($this);
            $index = var$6 % $this.$elementData.data.length | 0;
        }
        $existing = new ju_LinkedHashMap$LinkedHashMapEntry;
        ju_HashMap$HashEntry__init_($existing, $key, $hash);
        $existing.$chainForward = null;
        $existing.$chainBackward = null;
        var$10 = $this.$elementData.data;
        $existing.$next1 = var$10[$index];
        var$10[$index] = $existing;
        if (!$first) {
            $key = $this.$tail;
            if ($key === null)
                $this.$head = $existing;
            else
                $key.$chainForward = $existing;
            $existing.$chainBackward = $key;
            $this.$tail = $existing;
        } else {
            $key = $this.$head;
            if ($key === null)
                $this.$tail = $existing;
            else
                $key.$chainBackward = $existing;
            $existing.$chainForward = $key;
            $this.$head = $existing;
        }
        $entry = $existing;
    } else if ($forceMotion)
        ju_LinkedHashMap_linkEntry($this, $entry, $first);
    $existing = $entry.$value;
    $entry.$value = $value;
    return $existing;
},
ju_LinkedHashMap_linkEntry = ($this, $entry, $first) => {
    let $n, $p;
    if (!$first) {
        $n = $entry.$chainForward;
        if ($n === null)
            return;
        $p = $entry.$chainBackward;
        if ($p === null)
            $this.$head = $n;
        else
            $p.$chainForward = $n;
        $n.$chainBackward = $p;
        $n = $this.$tail;
        if ($n !== null)
            $n.$chainForward = $entry;
        $entry.$chainBackward = $n;
        $entry.$chainForward = null;
        $this.$tail = $entry;
    } else {
        $p = $entry.$chainBackward;
        if ($p === null)
            return;
        $n = $entry.$chainForward;
        if ($n === null)
            $this.$tail = $p;
        else
            $n.$chainBackward = $p;
        $p.$chainForward = $n;
        $n = $this.$head;
        if ($n !== null)
            $n.$chainBackward = $entry;
        $entry.$chainForward = $n;
        $entry.$chainBackward = null;
        $this.$head = $entry;
    }
},
ju_LinkedHashMap_removeLinkedEntry = ($this, $entry) => {
    let var$2, var$3, var$4, var$5, var$6;
    var$2 = $entry.$origKeyHash;
    var$3 = $this.$elementData.data;
    var$4 = var$2 & (var$3.length - 1 | 0);
    var$5 = var$3[var$4];
    if (var$5 === $entry)
        var$3[var$4] = $entry.$next1;
    else {
        while (true) {
            var$6 = var$5.$next1;
            if (var$6 === $entry)
                break;
            var$5 = var$6;
        }
        var$5.$next1 = $entry.$next1;
    }
    $this.$modCount = $this.$modCount + 1 | 0;
    $this.$elementCount = $this.$elementCount - 1 | 0;
    var$5 = $entry.$chainBackward;
    $entry = $entry.$chainForward;
    if (var$5 !== null) {
        var$5.$chainForward = $entry;
        if ($entry === null)
            $this.$tail = var$5;
        else
            $entry.$chainBackward = var$5;
    } else {
        $this.$head = $entry;
        if ($entry === null)
            $this.$tail = null;
        else
            $entry.$chainBackward = null;
    }
},
ju_LinkedHashMap_removeEldestEntry = ($this, $eldest) => {
    return 0;
},
ju_LinkedHashMap_clear = $this => {
    ju_HashMap_clear($this);
    $this.$head = null;
    $this.$tail = null;
},
aw_Rwg2Exports$3 = $rt_classWithoutFields(ju_LinkedHashMap),
aw_Rwg2Exports$3__init_ = ($this, $arg0, $arg1, $arg2) => {
    ju_LinkedHashMap__init_($this, $arg0, $arg1, $arg2);
},
aw_Rwg2Exports$3__init_0 = (var_0, var_1, var_2) => {
    let var_3 = new aw_Rwg2Exports$3();
    aw_Rwg2Exports$3__init_(var_3, var_0, var_1, var_2);
    return var_3;
},
aw_Rwg2Exports$3_removeEldestEntry = ($this, $e) => {
    return $this.$elementCount <= 64 ? 0 : 1;
},
nmi_Blocks = $rt_classWithoutFields(),
nmi_Blocks_air = null,
nmi_Blocks_bedrock = null,
nmi_Blocks_cobblestone = null,
nmi_Blocks_dirt = null,
nmi_Blocks_flowing_lava = null,
nmi_Blocks_flowing_water = null,
nmi_Blocks_glowstone = null,
nmi_Blocks_grass = null,
nmi_Blocks_gravel = null,
nmi_Blocks_ice = null,
nmi_Blocks_lava = null,
nmi_Blocks_obsidian = null,
nmi_Blocks_packed_ice = null,
nmi_Blocks_sand = null,
nmi_Blocks_sandstone = null,
nmi_Blocks_snow = null,
nmi_Blocks_snow_layer = null,
nmi_Blocks_stained_hardened_clay = null,
nmi_Blocks_stone = null,
nmi_Blocks_water = null,
nmi_Blocks_$callClinit = () => {
    nmi_Blocks_$callClinit = $rt_eraseClinit(nmi_Blocks);
    nmi_Blocks__clinit_();
},
nmi_Blocks__clinit_ = () => {
    nmi_Blocks_air = nmb_Block_named($rt_s(10));
    nmi_Blocks_bedrock = nmb_Block_named($rt_s(84));
    nmi_Blocks_cobblestone = nmb_Block_named($rt_s(85));
    nmi_Blocks_dirt = nmb_Block_named($rt_s(86));
    nmi_Blocks_flowing_lava = nmb_Block_named($rt_s(87));
    nmi_Blocks_flowing_water = nmb_Block_named($rt_s(88));
    nmi_Blocks_glowstone = nmb_Block_named($rt_s(89));
    nmi_Blocks_grass = nmb_Block_named($rt_s(90));
    nmi_Blocks_gravel = nmb_Block_named($rt_s(91));
    nmi_Blocks_ice = nmb_Block_named($rt_s(92));
    nmi_Blocks_lava = nmb_Block_named($rt_s(93));
    nmi_Blocks_obsidian = nmb_Block_named($rt_s(94));
    nmi_Blocks_packed_ice = nmb_Block_named($rt_s(95));
    nmi_Blocks_sand = nmb_Block_named($rt_s(96));
    nmi_Blocks_sandstone = nmb_Block_named($rt_s(97));
    nmi_Blocks_snow = nmb_Block_named($rt_s(98));
    nmi_Blocks_snow_layer = nmb_Block_named($rt_s(11));
    nmi_Blocks_stained_hardened_clay = nmb_Block_named($rt_s(99));
    nmi_Blocks_stone = nmb_Block_named($rt_s(100));
    nmi_Blocks_water = nmb_Block_named($rt_s(101));
},
ju_Comparator = $rt_classWithoutFields(0),
jl_String$_clinit_$lambda$_118_0 = $rt_classWithoutFields(),
jl_Character = $rt_classWithoutFields(),
jl_Character_TYPE = null,
jl_Character_characterCache = null,
jl_Character_$callClinit = () => {
    jl_Character_$callClinit = $rt_eraseClinit(jl_Character);
    jl_Character__clinit_();
},
jl_Character_forDigit = ($digit, $radix) => {
    jl_Character_$callClinit();
    if ($radix >= 2 && $radix <= 36 && $digit >= 0 && $digit < $radix)
        return $digit < 10 ? (48 + $digit | 0) & 65535 : ((97 + $digit | 0) - 10 | 0) & 65535;
    return 0;
},
jl_Character__clinit_ = () => {
    jl_Character_TYPE = $rt_cls($rt_charcls);
    jl_Character_characterCache = $rt_createArray(jl_Character, 128);
};
function otji_JSWrapper() {
    jl_Object.call(this);
    this.$js = null;
}
let aw_Rwg2Exports$1 = $rt_classWithoutFields(ju_LinkedHashMap),
aw_Rwg2Exports$1_removeEldestEntry = ($this, $entry) => {
    return $this.$elementCount <= 1024 ? 0 : 1;
},
aw_Rwg2Exports$2 = $rt_classWithoutFields(ju_LinkedHashMap),
aw_Rwg2Exports$2_removeEldestEntry = ($this, $entry) => {
    return $this.$elementCount <= 128 ? 0 : 1;
},
aw_BlendCache = $rt_classWithoutFields(),
aw_BlendCache_xs = null,
aw_BlendCache_zs = null,
aw_BlendCache_values = null,
aw_BlendCache_pages = null,
aw_BlendCache_current = null,
aw_BlendCache_paged = 0,
aw_BlendCache_currentX = 0,
aw_BlendCache_currentZ = 0,
aw_BlendCache_$callClinit = () => {
    aw_BlendCache_$callClinit = $rt_eraseClinit(aw_BlendCache);
    aw_BlendCache__clinit_();
},
aw_BlendCache_setPaged = $enabled => {
    aw_BlendCache_$callClinit();
    aw_BlendCache_paged = $enabled;
},
aw_BlendCache_sample = ($manager, $x, $z) => {
    let var$4, $px, var$6, $i, var$8, $pz, $key, $b, var$12, $index;
    aw_BlendCache_$callClinit();
    var$4 = $x >> 3;
    $px = var$4 & 255;
    var$6 = $z >> 3;
    $i = $px | (var$6 & 127) << 8;
    var$8 = aw_BlendCache_values.data;
    if (var$8[$i] !== null && aw_BlendCache_xs.data[$i] == $x && aw_BlendCache_zs.data[$i] == $z)
        return var$8[$i];
    if (aw_BlendCache_paged && !(($x | $z) & 7)) {
        $px = $x >> 7;
        $pz = $z >> 7;
        if (!(aw_BlendCache_current !== null && $px == aw_BlendCache_currentX && $pz == aw_BlendCache_currentZ)) {
            $key = Long_xor(Long_shl(Long_fromInt($px), 32), Long_and(Long_fromInt($pz), (4294967295n)));
            $b = aw_BlendCache_pages;
            var$12 = jl_Long_valueOf($key);
            var$8 = ju_LinkedHashMap_get($b, var$12);
            aw_BlendCache_current = var$8;
            if (var$8 === null) {
                aw_BlendCache_current = $rt_createArray(rbr_RealisticBiomeBase, 256);
                $b = aw_BlendCache_pages;
                var$12 = jl_Long_valueOf($key);
                var$8 = aw_BlendCache_current;
                ju_LinkedHashMap_put($b, var$12, var$8);
            }
            aw_BlendCache_currentX = $px;
            aw_BlendCache_currentZ = $pz;
        }
        $index = ((var$4 & 15) * 16 | 0) + (var$6 & 15) | 0;
        var$8 = aw_BlendCache_current.data;
        $b = var$8[$index];
        if ($b === null) {
            $b = rw_ChunkManagerRealistic_getBiomeDataAt($manager, $x, $z);
            var$8[$index] = $b;
        }
    } else
        $b = rw_ChunkManagerRealistic_getBiomeDataAt($manager, $x, $z);
    aw_BlendCache_xs.data[$i] = $x;
    aw_BlendCache_zs.data[$i] = $z;
    aw_BlendCache_values.data[$i] = $b;
    return $b;
},
aw_BlendCache__clinit_ = () => {
    let var$1;
    aw_BlendCache_xs = $rt_createIntArray(32768);
    aw_BlendCache_zs = $rt_createIntArray(32768);
    aw_BlendCache_values = $rt_createArray(rbr_RealisticBiomeBase, 32768);
    var$1 = new aw_BlendCache$1;
    ju_LinkedHashMap__init_(var$1, 256, 0.75, 1);
    aw_BlendCache_pages = var$1;
},
aw_BlendWeights = $rt_classWithoutFields(),
aw_BlendWeights_xs = null,
aw_BlendWeights_zs = null,
aw_BlendWeights_entries = null,
aw_BlendWeights_$callClinit = () => {
    aw_BlendWeights_$callClinit = $rt_eraseClinit(aw_BlendWeights);
    aw_BlendWeights__clinit_();
},
aw_BlendWeights_contains = ($x, $z) => {
    let $i;
    aw_BlendWeights_$callClinit();
    $i = $x >> 3 & 127 | ($z >> 3 & 63) << 7;
    return aw_BlendWeights_entries.data[$i] !== null && aw_BlendWeights_xs.data[$i] == $x && aw_BlendWeights_zs.data[$i] == $z ? 1 : 0;
},
aw_BlendWeights_fill = ($x, $z, $gx, $gz, $samples, $field, $target, $active, $count) => {
    let $wx, $wz, $index, $entry, var$14, $dx, $dz, $dense, $ids, $n, $i, $values, $id;
    aw_BlendWeights_$callClinit();
    $wx = $x + ($gx * 8 | 0) | 0;
    $wz = $z + ($gz * 8 | 0) | 0;
    $index = $wx >> 3 & 127 | ($wz >> 3 & 63) << 7;
    $entry = aw_BlendWeights_entries.data[$index];
    if (!($entry !== null && aw_BlendWeights_xs.data[$index] == $wx && aw_BlendWeights_zs.data[$index] == $wz)) {
        var$14 = $rt_createFloatArray(256).data;
        $dx = (-8);
        while ($dx <= 8) {
            $dz = (-8);
            while ($dz <= 8) {
                $dense = $samples.data;
                $ids = $field.data;
                $x = $dense[((((($gx + $dx | 0) + 9 | 0) * 21 | 0) + $gz | 0) + $dz | 0) + 9 | 0];
                var$14[$x] = Math.fround(var$14[$x] + $ids[($dx + 8 | 0) + (($dz + 8 | 0) * 17 | 0) | 0]);
                $dz = $dz + 1 | 0;
            }
            $dx = $dx + 1 | 0;
        }
        $n = 0;
        $i = 0;
        while ($i < $count) {
            if (var$14[$active.data[$i]] > 0.0)
                $n = $n + 1 | 0;
            $i = $i + 1 | 0;
        }
        $ids = $rt_createIntArray($n);
        $samples = $ids.data;
        $values = $rt_createFloatArray($n);
        $field = $values.data;
        $z = 0;
        $i = 0;
        while ($i < $count) {
            $id = $active.data[$i];
            if (var$14[$id] > 0.0) {
                $samples[$z] = $id;
                $x = $z + 1 | 0;
                $field[$z] = var$14[$id];
                $z = $x;
            }
            $i = $i + 1 | 0;
        }
        $entry = aw_BlendWeights$Entry__init_($ids, $values);
        aw_BlendWeights_entries.data[$index] = $entry;
        aw_BlendWeights_xs.data[$index] = $wx;
        aw_BlendWeights_zs.data[$index] = $wz;
    }
    $i = 0;
    while ($i < $count) {
        $samples = $active.data;
        $target.data[$samples[$i]] = 0.0;
        $i = $i + 1 | 0;
    }
    $i = 0;
    while (true) {
        $samples = $entry.$ids1.data;
        if ($i >= $samples.length)
            break;
        $target.data[$samples[$i]] = $entry.$weights.data[$i];
        $i = $i + 1 | 0;
    }
},
aw_BlendWeights__clinit_ = () => {
    aw_BlendWeights_xs = $rt_createIntArray(8192);
    aw_BlendWeights_zs = $rt_createIntArray(8192);
    aw_BlendWeights_entries = $rt_createArray(aw_BlendWeights$Entry, 8192);
},
aw_GpuBlendBatch = $rt_classWithoutFields(),
aw_GpuBlendBatch_pending = null,
aw_GpuBlendBatch_values = 0,
aw_GpuBlendBatch_field = null,
aw_GpuBlendBatch_$callClinit = () => {
    aw_GpuBlendBatch_$callClinit = $rt_eraseClinit(aw_GpuBlendBatch);
    aw_GpuBlendBatch__clinit_();
},
aw_GpuBlendBatch_clear = () => {
    aw_GpuBlendBatch_$callClinit();
    ju_ArrayList_clear(aw_GpuBlendBatch_pending);
    aw_GpuBlendBatch_values = 0;
    aw_GpuBlendBatch_field = null;
},
aw_GpuBlendBatch_prepare = ($manager, $generator, $x, $z, $width, $height, $step) => {
    let $stride, $plan, $chunks, $points, $data, var$13, $active, var$15, $flags, var$17, $center, var$19, $row, $col, $cx, $cz, $job, $count, $dx, $at, $dz, $wx, $wz, $b, $underlying, $dx_0, $id, $dominant, $i, $gx, $gz, $n, $packet, $flag, var$42;
    aw_GpuBlendBatch_$callClinit();
    aw_GpuBlendBatch_clear();
    if ($width >= 1 && $height >= 1 && Long_le(Long_mul(Long_fromInt($width), Long_fromInt($height)), Long_fromInt(256)) && $step >= 8 && $step <= 32 && !($step % 8 | 0)) {
        aw_GpuBlendBatch_field = $generator.$parabolicField;
        $stride = 16;
        while ($step % $stride | 0) {
            $stride = $stride / 2 | 0;
        }
        $plan = aw_MapBlendPlan_get($stride, jl_Math_floorMod($x, $stride), jl_Math_floorMod($z, $stride));
        $chunks = ju_HashSet__init_();
        $points = ju_HashSet__init_();
        $data = $rt_createIntArray(441);
        var$13 = $data.data;
        $active = $rt_createIntArray(256);
        var$15 = $active.data;
        $flags = $rt_createBooleanArray(256);
        var$17 = $flags.data;
        $center = $rt_createFloatArray(256);
        var$19 = $center.data;
        $row = 0;
        while ($row < $height) {
            $col = 0;
            while ($col < $width) {
                a: {
                    $cx = jl_Math_floorDiv($x + $rt_imul($col, $step) | 0, 16);
                    $cz = jl_Math_floorDiv($z + $rt_imul($row, $step) | 0, 16);
                    $job = jl_Long_valueOf(Long_xor(Long_shl(Long_fromInt($cx), 32), Long_and(Long_fromInt($cz), (4294967295n))));
                    if (ju_HashSet_add($chunks, $job) && aw_OceanCache_uniform($manager, $cx, $cz) === null) {
                        ju_Arrays_fill0($flags, 0);
                        $count = 0;
                        $dx = (-8);
                        $at = $cx * 16 | 0;
                        $cx = $cz * 16 | 0;
                        while ($dx < 13) {
                            $dz = (-8);
                            while ($dz < 13) {
                                $wx = ($at + ($dx * 8 | 0) | 0) - 8 | 0;
                                $wz = ($cx + ($dz * 8 | 0) | 0) - 8 | 0;
                                $b = aw_BlendCache_sample($manager, $wx, $wz);
                                if (!($b instanceof rbro_RealisticBiomeIslandVolcano))
                                    $underlying = $b;
                                else {
                                    $underlying = rw_ChunkManagerRealistic_getVolcanoUnderlyingBiome($manager, $wx, $wz);
                                    if ($underlying === null)
                                        $underlying = $b;
                                }
                                $dx_0 = ((($dx + 8 | 0) * 21 | 0) + $dz | 0) + 8 | 0;
                                $id = $underlying.$biomeID0;
                                var$13[$dx_0] = $id;
                                var$17[$id] = 1;
                                $dz = $dz + 1 | 0;
                            }
                            $dx = $dx + 1 | 0;
                        }
                        $id = 0;
                        while ($id < 256) {
                            if (var$17[$id]) {
                                $dx_0 = $count + 1 | 0;
                                var$15[$count] = $id;
                                $count = $dx_0;
                            }
                            $id = $id + 1 | 0;
                        }
                        aw_BlendWeights_fill($at, $cx, 1, 1, $data, $generator.$parabolicField, $center, $active, $count);
                        $dominant = 0;
                        $i = 0;
                        while ($i < $count) {
                            if (var$19[var$15[$i]] > 0.949999988079071 && aw_MapBiomeSafety_canSkipSurface(rbr_RealisticBiomeBase_getBiome(var$15[$i])))
                                $dominant = 1;
                            $i = $i + 1 | 0;
                        }
                        if (!$dominant) {
                            $gx = (-1);
                            while (true) {
                                if ($gx >= 4)
                                    break a;
                                $gz = (-1);
                                while ($gz < 4) {
                                    if ($plan.$huge0.data[(((($gx * 2 | 0) + 2 | 0) * 9 | 0) + ($gz * 2 | 0) | 0) + 2 | 0]) {
                                        $wx = $at + ($gx * 8 | 0) | 0;
                                        $wz = $cx + ($gz * 8 | 0) | 0;
                                        if (!aw_BlendWeights_contains($wx, $wz)) {
                                            $underlying = jl_Long_valueOf(Long_xor(Long_shl(Long_fromInt($wx), 32), Long_and(Long_fromInt($wz), (4294967295n))));
                                            if (ju_HashSet_add($points, $underlying)) {
                                                $job = aw_GpuBlendBatch$Job__init_0(null);
                                                $job.$x2 = $wx;
                                                $job.$z2 = $wz;
                                                $job.$samples = $rt_createIntArray(289);
                                                ju_Arrays_fill0($flags, 0);
                                                $n = 0;
                                                $dx_0 = (-8);
                                                while ($dx_0 <= 8) {
                                                    $dz = (-8);
                                                    while ($dz <= 8) {
                                                        $id = var$13[((((($gx + $dx_0 | 0) + 9 | 0) * 21 | 0) + $gz | 0) + $dz | 0) + 9 | 0];
                                                        $packet = $job.$samples.data;
                                                        $flag = $n + 1 | 0;
                                                        $packet[$n] = $id;
                                                        var$17[$id] = 1;
                                                        $dz = $dz + 1 | 0;
                                                        $n = $flag;
                                                    }
                                                    $dx_0 = $dx_0 + 1 | 0;
                                                }
                                                $dx_0 = 0;
                                                $id = var$17.length;
                                                $dz = 0;
                                                while ($dz < $id) {
                                                    if (var$17[$dz])
                                                        $dx_0 = $dx_0 + 1 | 0;
                                                    $dz = $dz + 1 | 0;
                                                }
                                                $packet = $rt_createIntArray($dx_0);
                                                var$42 = $packet.data;
                                                $job.$ids0 = $packet;
                                                $dx_0 = 0;
                                                $id = 0;
                                                while ($id < 256) {
                                                    if (var$17[$id]) {
                                                        $dz = $dx_0 + 1 | 0;
                                                        var$42[$dx_0] = $id;
                                                        $dx_0 = $dz;
                                                    }
                                                    $id = $id + 1 | 0;
                                                }
                                                ju_ArrayList_add(aw_GpuBlendBatch_pending, $job);
                                                aw_GpuBlendBatch_values = aw_GpuBlendBatch_values + $job.$ids0.data.length | 0;
                                            }
                                        }
                                    }
                                    $gz = $gz + 1 | 0;
                                }
                                $gx = $gx + 1 | 0;
                            }
                        }
                    }
                }
                $col = $col + 1 | 0;
            }
            $row = $row + 1 | 0;
        }
        if (ju_AbstractCollection_isEmpty(aw_GpuBlendBatch_pending))
            return $rt_createIntArray(0);
        $packet = $rt_createIntArray((291 + (ju_ArrayList_size(aw_GpuBlendBatch_pending) * 292 | 0) | 0) + aw_GpuBlendBatch_values | 0);
        var$13 = $packet.data;
        var$13[0] = ju_ArrayList_size(aw_GpuBlendBatch_pending);
        $z = 2;
        var$13[1] = aw_GpuBlendBatch_values;
        $dx_0 = (-8);
        while ($dx_0 <= 8) {
            $dz = (-8);
            while ($dz <= 8) {
                $width = $z + 1 | 0;
                var$13[$z] = $rt_floatToRawIntBits($generator.$parabolicField.data[($dx_0 + 8 | 0) + (($dz + 8 | 0) * 17 | 0) | 0]);
                $dz = $dz + 1 | 0;
                $z = $width;
            }
            $dx_0 = $dx_0 + 1 | 0;
        }
        $generator = ju_AbstractList_iterator(aw_GpuBlendBatch_pending);
        while (ju_AbstractList$1_hasNext($generator)) {
            $job = ju_AbstractList$1_next($generator);
            $x = $z + 1 | 0;
            var$13[$z] = $job.$x2;
            $width = $x + 1 | 0;
            var$13[$x] = $job.$z2;
            $z = $width + 1 | 0;
            var$17 = $job.$ids0.data;
            $x = var$17.length;
            var$13[$width] = $x;
            $width = 0;
            while ($width < $x) {
                $id = var$17[$width];
                $height = $z + 1 | 0;
                var$13[$z] = $id;
                $width = $width + 1 | 0;
                $z = $height;
            }
            var$17 = $job.$samples.data;
            $x = var$17.length;
            $width = 0;
            while ($width < $x) {
                $id = var$17[$width];
                $height = $z + 1 | 0;
                var$13[$z] = $id;
                $width = $width + 1 | 0;
                $z = $height;
            }
        }
        return $packet;
    }
    return $rt_createIntArray(0);
},
aw_GpuBlendBatch__clinit_ = () => {
    aw_GpuBlendBatch_pending = ju_ArrayList__init_();
},
aw_OceanCache = $rt_classWithoutFields(),
aw_OceanCache_xs = null,
aw_OceanCache_zs = null,
aw_OceanCache_valid = null,
aw_OceanCache_biomes = null,
aw_OceanCache_$callClinit = () => {
    aw_OceanCache_$callClinit = $rt_eraseClinit(aw_OceanCache);
    aw_OceanCache__clinit_();
},
aw_OceanCache_ocean = ($manager, $x, $z) => {
    let $b;
    aw_OceanCache_$callClinit();
    $b = aw_BlendCache_sample($manager, $x, $z);
    return jl_Object_getClass($b) !== $rt_cls(rbro_RealisticBiomeOcean) ? null : $b.$baseBiome;
},
aw_OceanCache_uniform = ($manager, $cx, $cz) => {
    let $x, $z, $result, $rx, var$8, $rz, var$10, var$11, var$12, var$13, var$14, var$15;
    aw_OceanCache_$callClinit();
    $x = $cx * 16 | 0;
    $z = $cz * 16 | 0;
    $result = aw_OceanCache_ocean($manager, $x + 8 | 0, $z + 8 | 0);
    if ($result === null)
        return null;
    $rx = jl_Math_floorDiv($x - 72 | 0, 64);
    $cz = $x + 88 | 0;
    $x = $z - 72 | 0;
    var$8 = $z + 88 | 0;
    while ($rx <= jl_Math_floorDiv($cz, 64)) {
        $rz = jl_Math_floorDiv($x, 64);
        while ($rz <= jl_Math_floorDiv(var$8, 64)) {
            $cx = $rt_imul($rx, (-1640531527)) ^ $rt_imul($rz, (-2048144789));
            var$10 = ($cx ^ ($cx >>> 16 | 0)) & 2047;
            if (aw_OceanCache_valid.data[var$10] && aw_OceanCache_xs.data[var$10] == $rx && aw_OceanCache_zs.data[var$10] == $rz)
                var$11 = aw_OceanCache_biomes.data[var$10];
            else {
                a: {
                    var$12 = $rx * 64 | 0;
                    var$13 = $rz * 64 | 0;
                    var$11 = aw_OceanCache_ocean($manager, var$12, var$13);
                    if (var$11 !== null) {
                        var$14 = 0;
                        while (var$14 < 64) {
                            var$15 = 0;
                            while (var$15 < 64) {
                                if (aw_OceanCache_ocean($manager, var$12 + var$14 | 0, var$13 + var$15 | 0) !== var$11) {
                                    var$11 = null;
                                    break a;
                                }
                                var$15 = var$15 + 8 | 0;
                            }
                            var$14 = var$14 + 8 | 0;
                        }
                    }
                }
                aw_OceanCache_xs.data[var$10] = $rx;
                aw_OceanCache_zs.data[var$10] = $rz;
                aw_OceanCache_biomes.data[var$10] = var$11;
                aw_OceanCache_valid.data[var$10] = 1;
            }
            if (var$11 !== $result)
                return null;
            $rz = $rz + 1 | 0;
        }
        $rx = $rx + 1 | 0;
    }
    return $result;
},
aw_OceanCache__clinit_ = () => {
    aw_OceanCache_xs = $rt_createIntArray(2048);
    aw_OceanCache_zs = $rt_createIntArray(2048);
    aw_OceanCache_valid = $rt_createBooleanArray(2048);
    aw_OceanCache_biomes = $rt_createArray(nmwb_BiomeGenBase, 2048);
};
function rw_ChunkManagerRealistic() {
    let a = this; jl_Object.call(a);
    a.$biomesToSpawnIn = null;
    a.$perlin = null;
    a.$cell = null;
    a.$biomecell = null;
    a.$climateWarp = null;
    a.$smallBiomePoints = null;
    a.$smallPointSample = null;
    a.$climatePointSample = null;
    a.$climateWarpSample = null;
    a.$climateWidth = 0.0;
    a.$biomeWidth = 0.0;
    a.$climateWarpStrength = 0.0;
    a.$climateBands = null;
    a.$climateBandBlend = 0.0;
    a.$climateBandDriftStrength = 0.0;
    a.$climateBandDriftScale = 0.0;
    a.$continental = 0;
    a.$perContinentTaintedLand = 0;
    a.$continents = null;
    a.$biomes_snow = null;
    a.$biomes_cold = null;
    a.$biomes_hot = null;
    a.$biomes_wet = null;
    a.$biomes_small = null;
    a.$biomes_test = null;
    a.$borderBiomes = null;
    a.$coldBorderBiomes = null;
    a.$hotBorderBiomes = null;
    a.$veryColdBorderBiomes = null;
    a.$veryHotBorderBiomes = null;
    a.$littoralBiomes = null;
    a.$smallBiomes = null;
    a.$islandBiomes = null;
    a.$smallIslandBiomes = null;
    a.$largeIslandBiomes = null;
    a.$biomes_snowLength = 0;
    a.$biomes_coldLength = 0;
    a.$biomes_hotLength = 0;
    a.$biomes_wetLength = 0;
    a.$biomes_smallLength = 0;
    a.$biomes_testLength = 0;
    a.$wetEnabled = 0;
    a.$smallEnabled = 0;
    a.$borderNoise = null;
    a.$biomeDataMap = null;
    a.$metaBiomeDataMap = null;
    a.$volcanoBaseHeightMap = null;
    a.$volcanoEligibilityMap = null;
    a.$lavaCaveEligibilityMap = null;
}
let rw_ChunkManagerRealistic__init_1 = $this => {
    let var$1;
    var$1 = new rw_ChunkManagerRealistic$1;
    var$1.$this$011 = $this;
    jl_ThreadLocal__init_(var$1);
    $this.$smallPointSample = var$1;
    var$1 = new rw_ChunkManagerRealistic$2;
    var$1.$this$08 = $this;
    jl_ThreadLocal__init_(var$1);
    $this.$climatePointSample = var$1;
    var$1 = new rw_ChunkManagerRealistic$3;
    var$1.$this$04 = $this;
    jl_ThreadLocal__init_(var$1);
    $this.$climateWarpSample = var$1;
    $this.$climateWidth = 1400.0;
    $this.$biomeWidth = 500.0;
    $this.$climateBandDriftScale = 1.0;
    $this.$biomeDataMap = gtmh_TLongObjectHashMap__init_();
    $this.$metaBiomeDataMap = gtmh_TLongByteHashMap__init_();
    var$1 = new gtmh_TLongFloatHashMap;
    var$1.$map1 = ju_HashMap__init_();
    $this.$volcanoBaseHeightMap = var$1;
    $this.$volcanoEligibilityMap = gtmh_TLongByteHashMap__init_();
    $this.$lavaCaveEligibilityMap = gtmh_TLongByteHashMap__init_();
    $this.$biomesToSpawnIn = ju_ArrayList__init_();
    $this.$borderNoise = $rt_createFloatArray(256);
},
rw_ChunkManagerRealistic__init_3 = () => {
    let var_0 = new rw_ChunkManagerRealistic();
    rw_ChunkManagerRealistic__init_1(var_0);
    return var_0;
},
rw_ChunkManagerRealistic__init_2 = ($this, $seed, $continental) => {
    rc_ContinentalConfig_$callClinit();
    rw_ChunkManagerRealistic__init_0($this, $seed, $continental, Math.fround(1400.0 * rc_ContinentalConfig_biomeSizeMultiplier), Math.fround(500.0 * rc_ContinentalConfig_biomeSizeMultiplier));
},
rw_ChunkManagerRealistic__init_ = (var_0, var_1) => {
    let var_2 = new rw_ChunkManagerRealistic();
    rw_ChunkManagerRealistic__init_2(var_2, var_0, var_1);
    return var_2;
},
rw_ChunkManagerRealistic__init_0 = ($this, $seed, $continental, $climateWidth, $biomeWidth) => {
    let var$5, var$6;
    rw_ChunkManagerRealistic__init_1($this);
    $this.$continental = $continental;
    $this.$climateWidth = $climateWidth;
    $this.$biomeWidth = $biomeWidth;
    $this.$climateWarpStrength = Math.fround($climateWidth * 0.800000011920929);
    rc_ClimateBandConfig_$callClinit();
    if (rc_ClimateBandConfig_enabled) {
        $this.$climateBands = ru_ClimateBands__init_(rc_ClimateBandConfig_snowWidth, rc_ClimateBandConfig_coldWidth, rc_ClimateBandConfig_hotWidth, rc_ClimateBandConfig_humidityWidth);
        $this.$climateBandBlend = Math.fround(rc_ClimateBandConfig_blendWidth * 0.5);
        $this.$climateWarpStrength = rc_ClimateBandConfig_warpStrength;
        $this.$climateBandDriftStrength = rc_ClimateBandConfig_driftStrength;
        $this.$climateBandDriftScale = rc_ClimateBandConfig_driftScale;
    }
    $this.$perlin = ru_NoiseSelector_createNoiseGenerator($seed);
    var$5 = ru_CellNoise__init_($seed, 0);
    $this.$cell = var$5;
    ru_CellNoise_setUseDistance(var$5, 1);
    $this.$biomecell = ru_CellNoise__init_($seed, 0);
    $this.$climateWarp = ru_NoiseSelector_createNoiseGenerator(Long_xor($seed, (-4942790177534073029n)));
    $this.$smallBiomePoints = ru_PoissonPointNoise__init_(Long_xor($seed, (5840696475078001361n)), 1020.0, 4);
    if ($continental)
        $this.$continents = ru_ContinentalNoise__init_(Long_xor($seed, (7640891576956012809n)));
    a: {
        $this.$biomes_snow = ju_ArrayList__init_();
        $this.$biomes_cold = ju_ArrayList__init_();
        $this.$biomes_hot = ju_ArrayList__init_();
        $this.$biomes_wet = ju_ArrayList__init_();
        $this.$biomes_small = ju_ArrayList__init_();
        $this.$biomes_test = ju_ArrayList__init_();
        $this.$borderBiomes = rw_ChunkManagerRealistic_lists($rt_wrapArray(ju_ArrayList, [rs_Support_snow.$border0, rs_Support_cold.$border0, rs_Support_hot.$border0, rs_Support_wet.$border0]));
        $this.$coldBorderBiomes = rw_ChunkManagerRealistic_lists($rt_wrapArray(ju_ArrayList, [rs_Support_snow.$coldBorder, rs_Support_cold.$coldBorder, rs_Support_hot.$coldBorder, rs_Support_wet.$coldBorder]));
        $this.$hotBorderBiomes = rw_ChunkManagerRealistic_lists($rt_wrapArray(ju_ArrayList, [rs_Support_snow.$hotBorder, rs_Support_cold.$hotBorder, rs_Support_hot.$hotBorder, rs_Support_wet.$hotBorder]));
        $this.$veryColdBorderBiomes = rw_ChunkManagerRealistic_lists($rt_wrapArray(ju_ArrayList, [rs_Support_snow.$veryColdBorder, rs_Support_cold.$veryColdBorder, rs_Support_hot.$veryColdBorder, rs_Support_wet.$veryColdBorder]));
        $this.$veryHotBorderBiomes = rw_ChunkManagerRealistic_lists($rt_wrapArray(ju_ArrayList, [rs_Support_snow.$veryHotBorder, rs_Support_cold.$veryHotBorder, rs_Support_hot.$veryHotBorder, rs_Support_wet.$veryHotBorder]));
        $this.$littoralBiomes = rw_ChunkManagerRealistic_lists($rt_wrapArray(ju_ArrayList, [rs_Support_snow.$littoral, rs_Support_cold.$littoral, rs_Support_hot.$littoral, rs_Support_wet.$littoral]));
        if ($continental) {
            rc_ContinentalConfig_$callClinit();
            if (rc_ContinentalConfig_perContinentTaintedLand && rs_Support_taintedLand !== null) {
                $continental = 1;
                break a;
            }
        }
        $continental = 0;
    }
    $this.$perContinentTaintedLand = $continental;
    $this.$smallBiomes = !$continental ? rw_ChunkManagerRealistic_lists($rt_wrapArray(ju_ArrayList, [rs_Support_snow.$small0, rs_Support_cold.$small0, rs_Support_hot.$small0, rs_Support_wet.$small0])) : rw_ChunkManagerRealistic_lists($rt_wrapArray(ju_ArrayList, [rw_ChunkManagerRealistic_without(rs_Support_snow.$small0, rs_Support_taintedLand), rw_ChunkManagerRealistic_without(rs_Support_cold.$small0, rs_Support_taintedLand), rw_ChunkManagerRealistic_without(rs_Support_hot.$small0, rs_Support_taintedLand), rw_ChunkManagerRealistic_without(rs_Support_wet.$small0,
    rs_Support_taintedLand)]));
    $this.$islandBiomes = rw_ChunkManagerRealistic_lists($rt_wrapArray(ju_ArrayList, [rs_Support_snow.$island, rs_Support_cold.$island, rs_Support_hot.$island, rs_Support_wet.$island]));
    $this.$smallIslandBiomes = rw_ChunkManagerRealistic_lists($rt_wrapArray(ju_ArrayList, [rs_Support_snow.$smallIsland, rs_Support_cold.$smallIsland, rs_Support_hot.$smallIsland, rs_Support_wet.$smallIsland]));
    $this.$largeIslandBiomes = rw_ChunkManagerRealistic_lists($rt_wrapArray(ju_ArrayList, [rs_Support_snow.$largeIsland, rs_Support_cold.$largeIsland, rs_Support_hot.$largeIsland, rs_Support_wet.$largeIsland]));
    var$5 = $this.$biomes_snow;
    rbr_RealisticBiomeBase_$callClinit();
    ju_ArrayList_add(var$5, rbr_RealisticBiomeBase_polar);
    ju_ArrayList_add($this.$biomes_snow, rbr_RealisticBiomeBase_snowHills);
    ju_ArrayList_add($this.$biomes_snow, rbr_RealisticBiomeBase_snowRivers);
    ju_ArrayList_add($this.$biomes_snow, rbr_RealisticBiomeBase_snowLakes);
    ju_ArrayList_add($this.$biomes_snow, rbr_RealisticBiomeBase_redwoodSnow);
    ju_ArrayList_add($this.$biomes_cold, rbr_RealisticBiomeBase_tundraHills);
    ju_ArrayList_add($this.$biomes_cold, rbr_RealisticBiomeBase_tundraPlains);
    ju_ArrayList_add($this.$biomes_cold, rbr_RealisticBiomeBase_taigaHills);
    ju_ArrayList_add($this.$biomes_cold, rbr_RealisticBiomeBase_taigaPlains);
    ju_ArrayList_add($this.$biomes_cold, rbr_RealisticBiomeBase_redwood);
    ju_ArrayList_add($this.$biomes_cold, rbr_RealisticBiomeBase_darkRedwood);
    ju_ArrayList_add($this.$biomes_cold, rbr_RealisticBiomeBase_darkRedwoodPlains);
    ju_ArrayList_add($this.$biomes_cold, rbr_RealisticBiomeBase_woodhills);
    ju_ArrayList_add($this.$biomes_cold, rbr_RealisticBiomeBase_woodmountains);
    ju_ArrayList_add($this.$biomes_cold, rbr_RealisticBiomeBase_woodhills);
    ju_ArrayList_add($this.$biomes_cold, rbr_RealisticBiomeBase_woodmountains);
    ju_ArrayList_add($this.$biomes_hot, rbr_RealisticBiomeBase_duneValleyForest);
    ju_ArrayList_add($this.$biomes_hot, rbr_RealisticBiomeBase_savanna);
    ju_ArrayList_add($this.$biomes_hot, rbr_RealisticBiomeBase_savannaForest);
    ju_ArrayList_add($this.$biomes_hot, rbr_RealisticBiomeBase_savannaDunes);
    ju_ArrayList_add($this.$biomes_hot, rbr_RealisticBiomeBase_stoneMountains);
    ju_ArrayList_add($this.$biomes_hot, rbr_RealisticBiomeBase_stoneMountainsCactus);
    ju_ArrayList_add($this.$biomes_hot, rbr_RealisticBiomeBase_hotForest);
    ju_ArrayList_add($this.$biomes_hot, rbr_RealisticBiomeBase_hotRedwood);
    ju_ArrayList_add($this.$biomes_hot, rbr_RealisticBiomeBase_canyonForest);
    ju_ArrayList_add($this.$biomes_hot, rbr_RealisticBiomeBase_mesaPlains);
    ju_ArrayList_add($this.$biomes_hot, rbr_RealisticBiomeBase_desert);
    ju_ArrayList_add($this.$biomes_hot, rbr_RealisticBiomeBase_desertMountains);
    ju_ArrayList_add($this.$biomes_hot, rbr_RealisticBiomeBase_duneValley);
    ju_ArrayList_add($this.$biomes_hot, rbr_RealisticBiomeBase_oasis);
    ju_ArrayList_add($this.$biomes_hot, rbr_RealisticBiomeBase_redDesertMountains);
    ju_ArrayList_add($this.$biomes_hot, rbr_RealisticBiomeBase_redDesertOasis);
    ju_ArrayList_add($this.$biomes_hot, rbr_RealisticBiomeBase_canyon);
    ju_ArrayList_add($this.$biomes_hot, rbr_RealisticBiomeBase_mesa);
    ju_ArrayList_add($this.$biomes_wet, rbr_RealisticBiomeBase_rainForestHigh);
    ju_ArrayList_add($this.$biomes_wet, rbr_RealisticBiomeBase_jungleHills);
    ju_ArrayList_add($this.$biomes_wet, rbr_RealisticBiomeBase_jungleCanyon);
    ju_ArrayList_add($this.$biomes_wet, rbr_RealisticBiomeBase_redwoodJungle);
    var$5 = $this.$biomes_snow;
    var$6 = rs_Support_biomes_snow;
    ju_AbstractCollection_addAll(var$5, var$6);
    var$5 = $this.$biomes_cold;
    var$6 = rs_Support_biomes_cold;
    ju_AbstractCollection_addAll(var$5, var$6);
    var$5 = $this.$biomes_hot;
    var$6 = rs_Support_biomes_hot;
    ju_AbstractCollection_addAll(var$5, var$6);
    var$5 = $this.$biomes_wet;
    var$6 = rs_Support_biomes_wet;
    ju_AbstractCollection_addAll(var$5, var$6);
    var$5 = $this.$biomes_small;
    var$6 = rs_Support_biomes_small;
    ju_AbstractCollection_addAll(var$5, var$6);
    var$5 = $this.$biomes_test;
    var$6 = rs_Support_biomes_test;
    ju_AbstractCollection_addAll(var$5, var$6);
    $this.$biomes_snowLength = ju_ArrayList_size($this.$biomes_snow);
    $this.$biomes_coldLength = ju_ArrayList_size($this.$biomes_cold);
    $this.$biomes_hotLength = ju_ArrayList_size($this.$biomes_hot);
    $this.$biomes_wetLength = ju_ArrayList_size($this.$biomes_wet);
    $this.$biomes_smallLength = ju_ArrayList_size($this.$biomes_small);
    $this.$biomes_testLength = ju_ArrayList_size($this.$biomes_test);
    $this.$wetEnabled = 0;
    if ($this.$biomes_wetLength > 0)
        $this.$wetEnabled = 1;
    $this.$smallEnabled = 0;
    if ($this.$biomes_smallLength > 1)
        $this.$smallEnabled = 1;
},
rw_ChunkManagerRealistic__init_4 = (var_0, var_1, var_2, var_3) => {
    let var_4 = new rw_ChunkManagerRealistic();
    rw_ChunkManagerRealistic__init_0(var_4, var_0, var_1, var_2, var_3);
    return var_4;
},
rw_ChunkManagerRealistic_getContinentValue = ($this, $x, $y) => {
    return $this.$continental ? (ru_ContinentalNoise_sampleLandform($this.$continents, rw_ChunkManagerRealistic_landmassX($x), rw_ChunkManagerRealistic_landmassZ($y))).$value6 : Math.fround(Math.fround(rw_ChunkManagerRealistic_getLegacyOceanValue($this, $x, $y) - 1.0) * 100.0);
},
rw_ChunkManagerRealistic_getVolcanoCoordinates = ($this, $x, $y) => {
    let $coordinates;
    if (!$this.$continental)
        return (-9223372036854775808n);
    $coordinates = ru_ContinentalNoise_getVolcanoCoordinates($this.$continents, rw_ChunkManagerRealistic_landmassX($x), rw_ChunkManagerRealistic_landmassZ($y), 130.0);
    if (!(Long_ne($coordinates, (-9223372036854775808n)) && rw_ChunkManagerRealistic_canGenerateVolcanoAt($this, $x, $y)))
        $coordinates = (-9223372036854775808n);
    return $coordinates;
},
rw_ChunkManagerRealistic_getVolcanoVicinityCoordinates = ($this, $x, $y) => {
    let $coordinates;
    if (!$this.$continental)
        return (-9223372036854775808n);
    $coordinates = ru_ContinentalNoise_getVolcanoVicinityCoordinates($this.$continents, rw_ChunkManagerRealistic_landmassX($x), rw_ChunkManagerRealistic_landmassZ($y));
    if (!(Long_ne($coordinates, (-9223372036854775808n)) && rw_ChunkManagerRealistic_canGenerateVolcanoAt($this, $x, $y)))
        $coordinates = (-9223372036854775808n);
    return $coordinates;
},
rw_ChunkManagerRealistic_getLavaCaveCoordinates = ($this, $x, $z) => {
    let var$3, $coordinates;
    if (!$this.$continental)
        return (-9223372036854775808n);
    var$3 = ru_ContinentalNoise_sampleLandform($this.$continents, rw_ChunkManagerRealistic_landmassX($x), rw_ChunkManagerRealistic_landmassZ($z));
    $coordinates = !var$3.$lavaCave ? (-9223372036854775808n) : Long_or(Long_shl(Long_fromInt($rt_floatToRawIntBits(var$3.$lavaCaveLocalX)), 32), Long_and(Long_fromInt($rt_floatToRawIntBits(var$3.$lavaCaveLocalZ)), (4294967295n)));
    if (!(Long_ne($coordinates, (-9223372036854775808n)) && rw_ChunkManagerRealistic_canGenerateLavaCaveAt($this, $x, $z)))
        $coordinates = (-9223372036854775808n);
    return $coordinates;
},
rw_ChunkManagerRealistic_getLavaCaveCenterCoordinates = ($this, $x, $z) => {
    let $center;
    if (!$this.$continental)
        return (-9223372036854775808n);
    $center = ru_ContinentalNoise_getLavaCaveCenterCoordinates($this.$continents, rw_ChunkManagerRealistic_landmassX($x), rw_ChunkManagerRealistic_landmassZ($z));
    if (Long_ne($center, (-9223372036854775808n)) && rw_ChunkManagerRealistic_canGenerateLavaCaveAt($this, $x, $z)) {
        $x = Long_hi($center);
        rc_MigrationConfig_$callClinit();
        return Long_or(Long_shl(Long_fromInt($x - rc_MigrationConfig_landmassOffsetX | 0), 32), Long_and(Long_fromInt(Long_lo($center) - rc_MigrationConfig_landmassOffsetZ | 0), (4294967295n)));
    }
    return (-9223372036854775808n);
},
rw_ChunkManagerRealistic_canGenerateLavaCaveAt = ($this, $x, $z) => {
    let $shiftedX, $shiftedZ, var$5, $center, $eligible;
    $shiftedX = rw_ChunkManagerRealistic_landmassX($x);
    $shiftedZ = rw_ChunkManagerRealistic_landmassZ($z);
    var$5 = (ru_ContinentalNoise_sampleLandform($this.$continents, $shiftedX, $shiftedZ)).$lavaCaveKey;
    if (Long_eq(var$5, (-9223372036854775808n)))
        return 0;
    if (gtmh_TLongByteHashMap_containsKey($this.$lavaCaveEligibilityMap, var$5))
        return gtmh_TLongByteHashMap_get($this.$lavaCaveEligibilityMap, var$5) != 1 ? 0 : 1;
    $center = ru_ContinentalNoise_getLavaCaveCenterCoordinates($this.$continents, $shiftedX, $shiftedZ);
    $x = Long_hi($center);
    rc_MigrationConfig_$callClinit();
    $eligible = !(rw_ChunkManagerRealistic_getNoiseAt($this, $x - rc_MigrationConfig_landmassOffsetX | 0, Long_lo($center) - rc_MigrationConfig_landmassOffsetZ | 0) > 63.0) ? 0 : 1;
    if (gtmh_TLongByteHashMap_size($this.$lavaCaveEligibilityMap) > 256)
        gtmh_TLongByteHashMap_clear($this.$lavaCaveEligibilityMap);
    gtmh_TLongByteHashMap_put($this.$lavaCaveEligibilityMap, var$5, (!$eligible ? 2 : 1) << 24 >> 24);
    return $eligible;
},
rw_ChunkManagerRealistic_canGenerateVolcanoAt = ($this, $x, $y) => {
    let $landmassX, $landmassZ, $key, $centerCoordinates, $centerX, $centerZ, $eligible, var$10, var$11, var$12;
    if (!(rs_Support_volcanoIsland instanceof rbro_RealisticBiomeIslandVolcano))
        return 0;
    $landmassX = rw_ChunkManagerRealistic_landmassX($x);
    $landmassZ = rw_ChunkManagerRealistic_landmassZ($y);
    $key = ru_ContinentalNoise_getVolcanoSeedKey($this.$continents, $landmassX, $landmassZ);
    if (Long_eq($key, (-9223372036854775808n)))
        return 0;
    if (gtmh_TLongByteHashMap_containsKey($this.$volcanoEligibilityMap, $key))
        return gtmh_TLongByteHashMap_get($this.$volcanoEligibilityMap, $key) != 1 ? 0 : 1;
    $centerCoordinates = ru_ContinentalNoise_getVolcanoCenterCoordinates($this.$continents, $landmassX, $landmassZ);
    $landmassX = Long_hi($centerCoordinates);
    rc_MigrationConfig_$callClinit();
    $centerX = $landmassX - rc_MigrationConfig_landmassOffsetX | 0;
    $centerZ = Long_lo($centerCoordinates) - rc_MigrationConfig_landmassOffsetZ | 0;
    $landmassX = jl_Math_ceil(160.0) | 0;
    $landmassZ = $rt_imul($landmassX, $landmassX);
    $eligible =  -$landmassX | 0;
    var$10 = $eligible;
    a: {
        while (var$10 <= $landmassX) {
            var$11 = $eligible;
            while (var$11 <= $landmassX) {
                if (($rt_imul(var$10, var$10) + $rt_imul(var$11, var$11) | 0) <= $landmassZ && rw_ChunkManagerRealistic_getRawRiverStrength($this, $centerX + var$10 | 0, $centerZ + var$11 | 0) < 0.0) {
                    $landmassX = 1;
                    break a;
                }
                var$11 = var$11 + 16 | 0;
            }
            var$10 = var$10 + 16 | 0;
        }
        $landmassX = 0;
    }
    b: {
        if (!$landmassX) {
            var$12 = rw_ChunkManagerRealistic_getVolcanoBaseHeight($this, $x, $y);
            if (!(Math.fround(Math.fround(var$12 + rbro_RealisticBiomeIslandVolcano_getRimHeightOffset(var$12)) + 2.0) <= 250.0) ? 0 : 1) {
                $eligible = 1;
                break b;
            }
        }
        $eligible = 0;
    }
    if (gtmh_TLongByteHashMap_size($this.$volcanoEligibilityMap) > 256)
        gtmh_TLongByteHashMap_clear($this.$volcanoEligibilityMap);
    gtmh_TLongByteHashMap_put($this.$volcanoEligibilityMap, $key, (!$eligible ? 2 : 1) << 24 >> 24);
    return $eligible;
},
rw_ChunkManagerRealistic_getTerrainOceanValue0 = ($this, $x, $y) => {
    return !$this.$continental ? rw_ChunkManagerRealistic_getLegacyOceanValue($this, $x, $y) : rw_ChunkManagerRealistic_getTerrainOceanValue($this, rw_ChunkManagerRealistic_getContinentValue($this, $x, $y));
},
rw_ChunkManagerRealistic_getTerrainOceanValue = ($this, $continent) => {
    let $value;
    $value = Math.fround(1.0 + Math.fround($continent / 100.0));
    if ($value < 0.0)
        $value = 0.0;
    else if ($value > 2.0)
        $value = 2.0;
    return $value;
},
rw_ChunkManagerRealistic_getLegacyOceanValue = ($this, $x, $y) => {
    let var$3, var$4, var$5, var$6, var$7, $sample1, $highest, var$10, var$11;
    var$3 = $this.$perlin;
    var$4 = $x;
    var$5 = Math.fround(Math.fround(var$4) / 1200.0);
    var$6 = $y;
    var$7 = Math.fround(Math.fround(var$6) / 1200.0);
    $sample1 = ru_PerlinNoise_noise2(var$3, var$5, var$7);
    $x = $rt_compare_less($sample1, 0.0);
    $highest = $x ? 0.0 : 1.0;
    var$10 = $this.$perlin;
    var$11 = Math.fround(Math.fround(Math.fround(var$4) - 100.0) / 1200.0);
    var$7 = Math.fround(Math.fround(var$6) / 1200.0);
    var$7 = ru_PerlinNoise_noise2(var$10, var$11, var$7);
    if (rw_ChunkManagerRealistic_diff($this, $sample1, var$7))
        $highest = jl_Math_max($highest, Math.fround(1.0 - jl_Math_abs(Math.fround($sample1 / jl_Math_abs(Math.fround($sample1 - var$7))))));
    else {
        var$10 = $this.$perlin;
        var$7 = Math.fround(Math.fround(Math.fround(var$4) + 100.0) / 1200.0);
        var$5 = Math.fround(Math.fround(var$6) / 1200.0);
        var$7 = ru_PerlinNoise_noise2(var$10, var$7, var$5);
        if (rw_ChunkManagerRealistic_diff($this, $sample1, var$7))
            $highest = jl_Math_max($highest, Math.fround(1.0 - jl_Math_abs(Math.fround($sample1 / jl_Math_abs(Math.fround($sample1 - var$7))))));
    }
    var$10 = $this.$perlin;
    var$7 = Math.fround(Math.fround(var$4) / 1200.0);
    var$5 = Math.fround(Math.fround(Math.fround(var$6) + 100.0) / 1200.0);
    var$7 = ru_PerlinNoise_noise2(var$10, var$7, var$5);
    if (rw_ChunkManagerRealistic_diff($this, $sample1, var$7))
        $highest = jl_Math_max($highest, Math.fround(1.0 - jl_Math_abs(Math.fround($sample1 / jl_Math_abs(Math.fround($sample1 - var$7))))));
    else {
        var$10 = $this.$perlin;
        var$7 = Math.fround(Math.fround(var$4) / 1200.0);
        var$4 = Math.fround(Math.fround(Math.fround(var$6) - 100.0) / 1200.0);
        var$7 = ru_PerlinNoise_noise2(var$10, var$7, var$4);
        if (rw_ChunkManagerRealistic_diff($this, $sample1, var$7))
            $highest = jl_Math_max($highest, Math.fround(1.0 - jl_Math_abs(Math.fround($sample1 / jl_Math_abs(Math.fround($sample1 - var$7))))));
    }
    if ($x > 0)
        $highest = Math.fround(2.0 - $highest);
    return $highest;
},
rw_ChunkManagerRealistic_diff = ($this, $sample1, $sample2) => {
    let var$3;
    a: {
        b: {
            if (!($sample1 < 0.0 && $sample2 > 0.0)) {
                if (!($sample1 > 0.0))
                    break b;
                if (!($sample2 < 0.0))
                    break b;
            }
            var$3 = 1;
            break a;
        }
        var$3 = 0;
    }
    return var$3;
},
rw_ChunkManagerRealistic_getBiomeGenAt = ($this, $par1, $par2) => {
    let $cave;
    if ($this.$continental && rs_Support_lavaCaveMarkerBiome !== null && Long_eq(rw_ChunkManagerRealistic_getVolcanoVicinityCoordinates($this, $par1, $par2), (-9223372036854775808n))) {
        $cave = rw_ChunkManagerRealistic_getLavaCaveCoordinates($this, $par1, $par2);
        if (Long_ne($cave, (-9223372036854775808n)) && rm_LavaCaveLandmark_isMarkerBiome($this.$perlin, ru_ContinentalNoise_unpackVolcanoX($cave), ru_ContinentalNoise_unpackVolcanoY($cave)))
            return rs_Support_lavaCaveMarkerBiome;
    }
    return (rw_ChunkManagerRealistic_getBiomeDataAt($this, $par1, $par2)).$baseBiome;
},
rw_ChunkManagerRealistic_getBiomeDataAt = ($this, $par1, $par2) => {
    let $coords, $output, $metaBiome, var$6, $continent, $climate, $islandBiomeSelected, $littoralBiomeSelected, var$11, $islandTier, var$13, $seedCoordinates, $seedX, $seedY, var$17;
    $coords = Long_or(Long_and(Long_fromInt($par1), (4294967295n)), Long_shl(Long_and(Long_fromInt($par2), (4294967295n)), 32));
    $output = gtmh_TLongObjectHashMap_get($this.$biomeDataMap, $coords);
    if ($output !== null)
        return $output;
    if (!$this.$continental) {
        $metaBiome = rw_ChunkManagerRealistic_getClimateAt($this, $par1, $par2);
        var$6 = rw_ChunkManagerRealistic_getLandBiomeAt($this, $par1, $par2, $metaBiome);
    } else {
        $continent = rw_ChunkManagerRealistic_getContinentValue($this, $par1, $par2);
        if ($continent < 0.0) {
            $metaBiome = 0;
            var$6 = rw_ChunkManagerRealistic_getOceanBiome($this, $continent, rw_ChunkManagerRealistic_getClimateAt($this, $par1, $par2), $par1, $par2);
        } else if (rs_Support_volcanoIsland instanceof rbro_RealisticBiomeIslandVolcano && Long_ne(rw_ChunkManagerRealistic_getVolcanoCoordinates($this, $par1, $par2), (-9223372036854775808n))) {
            $metaBiome = rw_ChunkManagerRealistic_getClimateAt($this, $par1, $par2);
            var$6 = rs_Support_volcanoIsland;
        } else {
            $climate = rw_ChunkManagerRealistic_getClimateAt($this, $par1, $par2);
            var$6 = null;
            $islandBiomeSelected = 0;
            $littoralBiomeSelected = 0;
            var$11 = $this.$continents;
            $output = ru_ContinentalNoise_sampleLandform(var$11, rw_ChunkManagerRealistic_landmassX($par1), rw_ChunkManagerRealistic_landmassZ($par2));
            if (!$output.$island0)
                $islandTier = (-1);
            else {
                var$13 = var$11.$islandWidthRange;
                $islandTier = !((var$13 === 0.0 ? 0.0 : ($output.$islandWidth - var$11.$minimumIslandWidth) / var$13) < 0.5) ? 1 : 0;
            }
            if ($islandTier < 0)
                $metaBiome = $climate;
            else {
                $output = ru_ContinentalNoise_sampleLandform($this.$continents, rw_ChunkManagerRealistic_landmassX($par1), rw_ChunkManagerRealistic_landmassZ($par2));
                $seedCoordinates = !$output.$island0 ? (-9223372036854775808n) : Long_or(Long_shl(Long_fromInt($output.$islandSeedX), 32), Long_and(Long_fromInt($output.$islandSeedZ), (4294967295n)));
                $seedX = Long_hi($seedCoordinates);
                $seedY = Long_lo($seedCoordinates);
                $metaBiome = rw_ChunkManagerRealistic_getClimateAt($this, $seedX, $seedY);
                var$6 = rw_ChunkManagerRealistic_selectIslandBiome($this, $islandTier, $metaBiome, $seedX, $seedY);
                if (var$6 !== null)
                    $islandBiomeSelected = 1;
                else
                    $metaBiome = $climate;
            }
            if (var$6 === null) {
                var$6 = rw_ChunkManagerRealistic_getLandBiomeAt($this, $par1, $par2, $climate);
                if ($continent < 432.0) {
                    var$17 = $this.$littoralBiomes.data;
                    $seedY = $climate - 1 | 0;
                    if (!ju_AbstractCollection_isEmpty(var$17[$seedY])) {
                        var$17 = $this.$littoralBiomes.data;
                        var$6 = rw_ChunkManagerRealistic_selectBiome($this, var$17[$seedY], var$17[$seedY].$size0, rw_ChunkManagerRealistic_biomeX($par1), rw_ChunkManagerRealistic_biomeZ($par2));
                        $littoralBiomeSelected = 1;
                    }
                }
            }
            if (!$islandBiomeSelected && !$littoralBiomeSelected && $continent < 24.0) {
                if (!(var$6.$baseBiome.$temperature < 0.15000000596046448)) {
                    rbr_RealisticBiomeBase_$callClinit();
                    var$6 = rbr_RealisticBiomeBase_coastDunes;
                } else {
                    rbr_RealisticBiomeBase_$callClinit();
                    var$6 = rbr_RealisticBiomeBase_coastIce;
                }
            }
        }
    }
    if (gtmh_TLongObjectHashMap_size($this.$biomeDataMap) > 4096) {
        gtmh_TLongObjectHashMap_clear($this.$biomeDataMap);
        gtmh_TLongByteHashMap_clear($this.$metaBiomeDataMap);
    }
    gtmh_TLongObjectHashMap_put($this.$biomeDataMap, $coords, var$6);
    gtmh_TLongByteHashMap_put($this.$metaBiomeDataMap, $coords, $metaBiome << 24 >> 24);
    return var$6;
},
rw_ChunkManagerRealistic_getVolcanoBaseHeight = ($this, $x, $y) => {
    let $landmassX, $landmassZ, $seedCoordinates, var$6, $biome, var$8, $centerCoordinates, $centerX, $centerY, $climate, $continent, $river, $height;
    $landmassX = rw_ChunkManagerRealistic_landmassX($x);
    $landmassZ = rw_ChunkManagerRealistic_landmassZ($y);
    $seedCoordinates = ru_ContinentalNoise_getVolcanoSeedKey($this.$continents, $landmassX, $landmassZ);
    if (Long_eq($seedCoordinates, (-9223372036854775808n)))
        return 63.0;
    if (ju_HashMap_containsKey($this.$volcanoBaseHeightMap.$map1, jl_Long_valueOf($seedCoordinates))) {
        var$6 = $this.$volcanoBaseHeightMap.$map1;
        $biome = jl_Long_valueOf($seedCoordinates);
        var$8 = jl_Float_valueOf(0.0);
        return (ju_Map_getOrDefault(var$6, $biome, var$8)).$value4;
    }
    $centerCoordinates = ru_ContinentalNoise_getVolcanoCenterCoordinates($this.$continents, $landmassX, $landmassZ);
    $x = Long_hi($centerCoordinates);
    rc_MigrationConfig_$callClinit();
    $centerX = $x - rc_MigrationConfig_landmassOffsetX | 0;
    $centerY = Long_lo($centerCoordinates) - rc_MigrationConfig_landmassOffsetZ | 0;
    $climate = rw_ChunkManagerRealistic_getClimateAt($this, $centerX, $centerY);
    $biome = !ru_ContinentalNoise_isIslandVolcano($this.$continents, $landmassX, $landmassZ) ? rw_ChunkManagerRealistic_getLandBiomeAt($this, $centerX, $centerY, $climate) : rw_ChunkManagerRealistic_selectIslandBiome($this, 1, $climate, $centerX, $centerY);
    if ($biome === null)
        $biome = rw_ChunkManagerRealistic_getLandBiomeAt($this, $centerX, $centerY, $climate);
    $continent = rw_ChunkManagerRealistic_getContinentValue($this, $centerX, $centerY);
    $river = rw_ChunkManagerRealistic_getRawRiverStrength($this, $centerX, $centerY);
    $height = rw_ChunkManagerRealistic_calculateRiver0($this, $centerX, $centerY, $river, $biome.$rNoise0($this.$perlin, $this.$cell, $centerX, $centerY, rw_ChunkManagerRealistic_getTerrainOceanValue($this, $continent), 1.0, Math.fround($river + 1.0), $continent));
    var$6 = $this.$volcanoBaseHeightMap.$map1;
    if (var$6.$elementCount > 256)
        ju_HashMap_clear(var$6);
    ju_HashMap_put($this.$volcanoBaseHeightMap.$map1, jl_Long_valueOf($seedCoordinates), jl_Float_valueOf($height));
    return $height;
},
rw_ChunkManagerRealistic_getVolcanoUnderlyingBiome = ($this, $x, $y) => {
    let $shiftedX, $shiftedZ, $centerCoordinates, $centerZ, $centerX, $climate, $biome;
    $shiftedX = rw_ChunkManagerRealistic_landmassX($x);
    $shiftedZ = rw_ChunkManagerRealistic_landmassZ($y);
    $centerCoordinates = ru_ContinentalNoise_getVolcanoCenterCoordinates($this.$continents, $shiftedX, $shiftedZ);
    if (Long_eq($centerCoordinates, (-9223372036854775808n)))
        return null;
    $centerZ = Long_hi($centerCoordinates);
    rc_MigrationConfig_$callClinit();
    $centerX = $centerZ - rc_MigrationConfig_landmassOffsetX | 0;
    $centerZ = Long_lo($centerCoordinates) - rc_MigrationConfig_landmassOffsetZ | 0;
    $climate = rw_ChunkManagerRealistic_getClimateAt($this, $centerX, $centerZ);
    $biome = !ru_ContinentalNoise_isIslandVolcano($this.$continents, $shiftedX, $shiftedZ) ? rw_ChunkManagerRealistic_getLandBiomeAt($this, $x, $y, rw_ChunkManagerRealistic_getClimateAt($this, $x, $y)) : rw_ChunkManagerRealistic_selectIslandBiome($this, 1, $climate, $centerX, $centerZ);
    if ($biome === null)
        $biome = rw_ChunkManagerRealistic_getLandBiomeAt($this, $centerX, $centerZ, $climate);
    return $biome;
},
rw_ChunkManagerRealistic_selectIslandBiome = ($this, $tier, $climate, $seedX, $seedY) => {
    let $sized, $general;
    $sized = $tier ? $this.$largeIslandBiomes.data[$climate - 1 | 0] : $this.$smallIslandBiomes.data[$climate - 1 | 0];
    $general = $this.$islandBiomes.data[$climate - 1 | 0];
    return ju_AbstractCollection_isEmpty($general) && ju_AbstractCollection_isEmpty($sized) ? null : rw_ChunkManagerRealistic_selectCombinedBiome($this, $general, $sized, rw_ChunkManagerRealistic_biomeX($seedX), rw_ChunkManagerRealistic_biomeZ($seedY));
},
rw_ChunkManagerRealistic_getOceanBiome = ($this, $continent, $climate, $x, $y) => {
    let var$5, $biomeX, $biomeZ, var$8, $patch, var$10, var$11, var$12, var$13;
    if ($continent < (-300.0)) {
        var$5 = $rt_createArray(rbr_RealisticBiomeBase, 5).data;
        var$5[0] = null;
        var$5[1] = rs_Support_oceanDeepSnow;
        var$5[2] = rs_Support_oceanDeepCold;
        var$5[3] = rs_Support_oceanDeepHot;
        var$5[4] = rs_Support_oceanDeepWet;
        return var$5[$climate];
    }
    $biomeX = rw_ChunkManagerRealistic_biomeX($x);
    $biomeZ = rw_ChunkManagerRealistic_biomeZ($y);
    var$8 = $this.$perlin;
    $patch = $biomeX;
    var$10 = Math.fround(Math.fround($patch) / 180.0);
    var$11 = $biomeZ;
    var$12 = Math.fround(Math.fround(var$11) / 180.0);
    var$12 = Math.fround(ru_PerlinNoise_noise2(var$8, var$10, var$12) * 0.699999988079071);
    var$13 = $this.$perlin;
    $patch = Math.fround(Math.fround($patch) / 55.0);
    var$10 = Math.fround(Math.fround(var$11) / 55.0);
    $patch = Math.fround(var$12 + Math.fround(ru_PerlinNoise_noise2(var$13, $patch, var$10) * 0.30000001192092896));
    if (!($climate != 1 && $climate != 2) && $continent < (-90.0) && $patch > 0.0)
        return rs_Support_oceanShallowKelp;
    if (!($climate != 3 && $climate != 4) && $continent < (-20.0) && $continent > (-150.0) && $patch > 0.07000000029802322)
        return rs_Support_oceanShallowCoral;
    var$5 = $rt_createArray(rbr_RealisticBiomeBase, 5).data;
    var$5[0] = null;
    var$5[1] = rs_Support_oceanShallowSnow;
    var$5[2] = rs_Support_oceanShallowCold;
    var$5[3] = rs_Support_oceanShallowHot;
    var$5[4] = rs_Support_oceanShallowWet;
    return var$5[$climate];
},
rw_ChunkManagerRealistic_getClimateAt = ($this, $x, $y) => {
    let var$3, $warped, var$5, var$6, var$7, $temperatureCell;
    if ($this.$climateBands === null) {
        var$3 = jl_ThreadLocal_get($this.$climateWarpSample);
        $warped = var$3.data;
        rw_ChunkManagerRealistic_warpClimateCoordinates($this, rw_ChunkManagerRealistic_biomeX($x), rw_ChunkManagerRealistic_biomeZ($y), var$3);
        var$5 = $this.$biomecell;
        var$6 = $warped[0] + 4000.0;
        var$7 = $this.$climateWidth;
        return rw_ChunkManagerRealistic_getClimateFromValue($this, Math.fround(Math.fround(ru_CellNoise_noise(var$5, var$6 / var$7, $warped[1] / var$7, 1.0) * 0.5) + 0.5));
    }
    $warped = jl_ThreadLocal_get($this.$climateWarpSample);
    var$3 = $warped.data;
    rw_ChunkManagerRealistic_warpClimateCoordinates($this, rw_ChunkManagerRealistic_biomeX($x), rw_ChunkManagerRealistic_biomeZ($y), $warped);
    var$5 = $this.$biomecell;
    var$7 = var$3[0] + 4000.0;
    var$6 = $this.$climateWidth;
    $temperatureCell = ru_CellNoise_noise(var$5, var$7 / var$6, var$3[1] / var$6, 1.0);
    return ru_ClimateBands_climateAt($this.$climateBands, rw_ChunkManagerRealistic_getBandedHumidityX($this, $warped), var$3[1] + Math.fround($temperatureCell * $this.$climateBandBlend));
},
rw_ChunkManagerRealistic_getBandedHumidityX = ($this, $warped) => {
    let var$2, var$3, var$4, var$5;
    $warped = $warped.data;
    var$2 = $warped[0];
    var$3 = $this.$biomecell;
    var$4 = $warped[0] - 9000.0;
    var$5 = $this.$climateWidth;
    return var$2 + Math.fround(ru_CellNoise_noise(var$3, var$4 / var$5, ($warped[1] + 7000.0) / var$5, 1.0) * $this.$climateBandBlend);
},
rw_ChunkManagerRealistic_getClimateFromValue = ($this, $climate) => {
    if (!$this.$wetEnabled)
        return $climate < 0.30393749475479126 ? 1 : !($climate < 0.6237499713897705) ? 3 : 2;
    return $climate < 0.2251874953508377 ? 1 : $climate < 0.5450000166893005 ? 2 : !($climate < 0.7799999713897705) ? 4 : 3;
},
rw_ChunkManagerRealistic_warpClimateCoordinates = ($this, $x, $y, $output) => {
    let $scale, $strength, $driftX, $driftY, var$8, var$9, var$10, var$11, var$12, var$13;
    $output = $output.data;
    $scale = Math.fround($this.$climateWidth * 0.4000000059604645);
    $strength = $this.$climateWarpStrength;
    $driftX = $x;
    $driftY = Math.fround($driftX);
    var$8 = $this.$climateWarp;
    var$9 = Math.fround(Math.fround($driftX) / $scale);
    var$10 = $y;
    var$11 = Math.fround(Math.fround(var$10) / $scale);
    $output[0] = Math.fround($driftY + Math.fround(ru_PerlinNoise_noise2(var$8, var$9, var$11) * $strength));
    $driftY = Math.fround(var$10);
    var$8 = $this.$climateWarp;
    var$9 = Math.fround(Math.fround(Math.fround($driftX) + 1731.0) / $scale);
    $scale = Math.fround(Math.fround(Math.fround(var$10) - 2459.0) / $scale);
    $output[1] = Math.fround($driftY + Math.fround(ru_PerlinNoise_noise2(var$8, var$9, $scale) * $strength));
    if ($this.$climateBandDriftStrength > 0.0) {
        $driftX = Math.fround(Math.fround(Math.fround($driftX) - 52391.0) / $this.$climateBandDriftScale);
        $driftY = Math.fround(Math.fround(Math.fround(var$10) + 28411.0) / $this.$climateBandDriftScale);
        $output[0] = $output[0] + Math.fround(ru_PerlinNoise_noise2($this.$climateWarp, $driftX, $driftY) * $this.$climateBandDriftStrength);
        var$12 = $output[1];
        var$13 = $this.$climateWarp;
        $driftX = Math.fround($driftX + 91.69999694824219);
        $strength = Math.fround($driftY - 53.29999923706055);
        $output[1] = var$12 + Math.fround(ru_PerlinNoise_noise2(var$13, $driftX, $strength) * $this.$climateBandDriftStrength);
    }
},
rw_ChunkManagerRealistic_selectBiome = ($this, $biomes, $length, $x, $y) => {
    let $value;
    $value = rw_ChunkManagerRealistic_sampleBiomeSelector($this, $x, $y);
    if ($value < 0.0)
        $value = 0.0;
    else if ($value >= 0.9999998807907104)
        $value = 0.9999998807907104;
    $length = Math.fround($value * Math.fround($length)) | 0;
    return ju_ArrayList_get($biomes, $length);
},
rw_ChunkManagerRealistic_sampleBiomeSelector = ($this, $x, $y) => {
    let $scale, $strength, var$5, var$6, var$7, var$8, $warpedY, $warpedX, var$11;
    $scale = Math.fround($this.$biomeWidth * 0.4000000059604645);
    $strength = Math.fround($this.$biomeWidth * 0.17499999701976776);
    var$5 = $x;
    var$6 = Math.fround(var$5);
    var$7 = $this.$climateWarp;
    var$8 = Math.fround(Math.fround(Math.fround(var$5) - 8191.0) / $scale);
    $warpedY = $y;
    $warpedX = Math.fround(Math.fround(Math.fround($warpedY) + 3137.0) / $scale);
    $warpedX = Math.fround(var$6 + Math.fround(ru_PerlinNoise_noise2(var$7, var$8, $warpedX) * $strength));
    var$6 = Math.fround($warpedY);
    var$11 = $this.$climateWarp;
    var$5 = Math.fround(Math.fround(Math.fround(var$5) + 5171.0) / $scale);
    $warpedY = Math.fround(Math.fround(Math.fround($warpedY) - 6971.0) / $scale);
    $warpedY = Math.fround(var$6 + Math.fround(ru_PerlinNoise_noise2(var$11, var$5, $warpedY) * $strength));
    return Math.fround(Math.fround(ru_CellNoise_noise($this.$biomecell, Math.fround($warpedX / $this.$biomeWidth), Math.fround($warpedY / $this.$biomeWidth), 1.0) * 0.5) + 0.5);
},
rw_ChunkManagerRealistic_getLandBiomeAt = ($this, $par1, $par2, $climate) => {
    let var$4, var$5, $climateIndex, $small, $point, $climatePoints, $warped, $directional, var$12, var$13, $neighborClimate, var$15, $climateBorder, $borderDirection, $extremeDirectional, $shared;
    if ($this.$perContinentTaintedLand && (ru_ContinentalNoise_sampleLandform($this.$continents, rw_ChunkManagerRealistic_landmassX($par1), rw_ChunkManagerRealistic_landmassZ($par2))).$taintedLand)
        return rs_Support_taintedLand;
    var$4 = rw_ChunkManagerRealistic_biomeX($par1);
    var$5 = rw_ChunkManagerRealistic_biomeZ($par2);
    $climateIndex = $climate - 1 | 0;
    $small = $this.$smallBiomes.data[$climateIndex];
    if (!ju_AbstractCollection_isEmpty($small)) {
        $point = jl_ThreadLocal_get($this.$smallPointSample);
        $climatePoints = $point.data;
        ru_PoissonPointNoise_sample($this.$smallBiomePoints, var$4, var$5, $point);
        if ($climatePoints[0] < 75.0)
            return rw_ChunkManagerRealistic_selectBiome($this, $small, $small.$size0, $climatePoints[3] | 0, $climatePoints[4] | 0);
    }
    $climatePoints = jl_ThreadLocal_get($this.$climatePointSample);
    $warped = jl_ThreadLocal_get($this.$climateWarpSample);
    $point = $warped.data;
    rw_ChunkManagerRealistic_warpClimateCoordinates($this, var$4, var$5, $warped);
    $directional = $this.$biomecell;
    var$12 = $point[0] + 4000.0;
    var$13 = $this.$climateWidth;
    ru_CellNoise_sampleTwo2D($directional, var$12 / var$13, $point[1] / var$13, 1.0, $climatePoints);
    if ($this.$climateBands === null)
        $neighborClimate = rw_ChunkManagerRealistic_getClimateFromValue($this, Math.fround($climatePoints.data[3] * 0.5 + 0.5));
    else {
        var$15 = $climatePoints.data;
        var$12 = rw_ChunkManagerRealistic_getBandedHumidityX($this, $warped);
        $directional = $this.$climateBands;
        var$13 = $point[1] + var$15[1] * $this.$climateBandBlend;
        $par1 = ru_ClimateBands_climateAt($directional, var$12, var$13);
        $neighborClimate = ru_ClimateBands_climateAt($directional, var$12, var$13 - 288.0);
        if ($neighborClimate == $par1) {
            $neighborClimate = ru_ClimateBands_climateAt($directional, var$12, var$13 + 288.0);
            if ($neighborClimate == $par1) {
                $neighborClimate = ru_ClimateBands_climateAt($directional, var$12 - 288.0, var$13);
                if ($neighborClimate == $par1)
                    $neighborClimate = ru_ClimateBands_climateAt($directional, var$12 + 288.0, var$13);
            }
        }
        if ($neighborClimate == $climate && !((var$15[2] - var$15[0]) * $this.$climateWidth >= 288.0))
            $neighborClimate = ru_ClimateBands_climateAt($this.$climateBands, var$12, $point[1] + var$15[3] * $this.$climateBandBlend);
    }
    a: {
        b: {
            $par1 = $rt_compare($neighborClimate, $climate);
            if ($par1) {
                if ($this.$climateBands !== null)
                    break b;
                $point = $climatePoints.data;
                if (($point[2] - $point[0]) * $this.$climateWidth < 288.0)
                    break b;
            }
            $climateBorder = 0;
            break a;
        }
        $climateBorder = 1;
    }
    if ($climateBorder) {
        $borderDirection = $par1 >= 0 ? 1 : (-1);
        if ($this.$climateBands === null ? (jl_Math_abs0($neighborClimate - $climate | 0) <= 1 ? 0 : 1) : jl_Math_abs0(jl_Math_min($neighborClimate, 3) - jl_Math_min($climate, 3) | 0) <= 1 ? 0 : 1) {
            $extremeDirectional = $borderDirection >= 0 ? $this.$veryHotBorderBiomes.data[$climateIndex] : $this.$veryColdBorderBiomes.data[$climateIndex];
            if (!ju_AbstractCollection_isEmpty($extremeDirectional))
                return rw_ChunkManagerRealistic_selectBiome($this, $extremeDirectional, $extremeDirectional.$size0, var$4, var$5);
        }
        $directional = $borderDirection >= 0 ? $this.$hotBorderBiomes.data[$climateIndex] : $this.$coldBorderBiomes.data[$climateIndex];
        $shared = $this.$borderBiomes.data[$climateIndex];
        if (!(ju_AbstractCollection_isEmpty($shared) && ju_AbstractCollection_isEmpty($directional)))
            return rw_ChunkManagerRealistic_selectCombinedBiome($this, $shared, $directional, var$4, var$5);
    }
    c: {
        switch ($climate) {
            case 1:
                break;
            case 2:
                return rw_ChunkManagerRealistic_selectBiome($this, $this.$biomes_cold, $this.$biomes_coldLength, var$4, var$5);
            case 3:
                break c;
            case 4:
                return rw_ChunkManagerRealistic_selectBiome($this, $this.$biomes_wet, $this.$biomes_wetLength, var$4, var$5);
            default:
                break c;
        }
        return rw_ChunkManagerRealistic_selectBiome($this, $this.$biomes_snow, $this.$biomes_snowLength, var$4, var$5);
    }
    return rw_ChunkManagerRealistic_selectBiome($this, $this.$biomes_hot, $this.$biomes_hotLength, var$4, var$5);
},
rw_ChunkManagerRealistic_selectCombinedBiome = ($this, $shared, $directional, $x, $y) => {
    let $index, $length;
    $shared = $shared;
    $index = $shared.$size0;
    $directional = $directional;
    $length = $index + $directional.$size0 | 0;
    $index = Math.fround(jl_Math_max(0.0, jl_Math_min0(0.9999998807907104, rw_ChunkManagerRealistic_sampleBiomeSelector($this, $x, $y))) * Math.fround($length)) | 0;
    $x = $shared.$size0;
    return $index < $x ? ju_ArrayList_get($shared, $index) : ju_ArrayList_get($directional, $index - $x | 0);
},
rw_ChunkManagerRealistic_lists = $lists => {
    return $lists;
},
rw_ChunkManagerRealistic_without = ($biomes, $excluded) => {
    let var$3, var$4, $filtered, var$6, var$7, var$8;
    var$3 = ju_AbstractList_iterator($biomes);
    a: {
        while (ju_AbstractList$1_hasNext(var$3)) {
            if (ju_Objects_equals(ju_AbstractList$1_next(var$3), $excluded)) {
                var$4 = 1;
                break a;
            }
        }
        var$4 = 0;
    }
    if (!var$4)
        return $biomes;
    $filtered = ju_ArrayList__init_2($biomes);
    var$3 = $filtered;
    var$6 = var$3.$size0;
    var$4 = 0;
    b: {
        while (true) {
            if (var$4 >= var$6) {
                var$4 = (-1);
                break b;
            }
            if (ju_Objects_equals($excluded, ju_ArrayList_get(var$3, var$4)))
                break;
            var$4 = var$4 + 1 | 0;
        }
    }
    if (var$4 >= 0) {
        ju_ArrayList_checkIndex($filtered, var$4);
        var$6 = $filtered.$size0 - 1 | 0;
        $filtered.$size0 = var$6;
        while (var$4 < var$6) {
            var$7 = $filtered.$array.data;
            var$8 = var$4 + 1 | 0;
            var$7[var$4] = var$7[var$8];
            var$4 = var$8;
        }
        $filtered.$array.data[var$6] = null;
        $filtered.$modCount0 = $filtered.$modCount0 + 1 | 0;
    }
    return $filtered;
},
rw_ChunkManagerRealistic_getNoiseAt = ($this, $x, $y) => {
    let $river, $ocean;
    $river = Math.fround(rw_ChunkManagerRealistic_getRiverStrength1($this, $x, $y) + 1.0);
    if ($river < 0.5)
        return 59.0;
    $ocean = rw_ChunkManagerRealistic_getTerrainOceanValue0($this, $x, $y);
    return (rw_ChunkManagerRealistic_getBiomeDataAt($this, $x, $y)).$rNoise($this.$perlin, $this.$cell, $x, $y, $ocean, 1.0, $river);
},
rw_ChunkManagerRealistic_calculateRiver0 = ($this, $x, $y, $st, $biomeHeight) => {
    let var$5, $pX, var$7, var$8, $riverCarving, $pY, var$11;
    if ($st < 0.0 && $biomeHeight > 59.0) {
        var$5 = $x;
        $pX = Math.fround(var$5);
        var$7 = $this.$perlin;
        var$8 = $y;
        $st = Math.fround(Math.fround(var$8) / 240.0);
        $pX = Math.fround($pX + Math.fround(ru_PerlinNoise_noise1(var$7, $st) * 220.0));
        $st = Math.fround(var$8);
        var$7 = $this.$perlin;
        $riverCarving = Math.fround(Math.fround(var$5) / 240.0);
        $pY = Math.fround($st + Math.fround(ru_PerlinNoise_noise1(var$7, $riverCarving) * 220.0));
        $riverCarving = ru_CellNoise_border($this.$cell, $pX / 1250.0, $pY / 1250.0, 0.038461538461538464, 1.0);
        $pX = Math.fround($biomeHeight * Math.fround($riverCarving + 1.0));
        var$11 = $this.$perlin;
        $st = Math.fround(Math.fround(var$5) / 12.0);
        $pY = Math.fround(Math.fround(var$8) / 12.0);
        $st = Math.fround(59.0 + Math.fround(ru_PerlinNoise_noise2(var$11, $st, $pY) * 2.0));
        var$7 = $this.$perlin;
        $biomeHeight = Math.fround(Math.fround(var$5) / 8.0);
        var$5 = Math.fround(Math.fround(var$8) / 8.0);
        return Math.fround($pX + Math.fround(Math.fround($st + Math.fround(ru_PerlinNoise_noise2(var$7, $biomeHeight, var$5) * 1.5)) * Math.fround( -$riverCarving)));
    }
    return $biomeHeight;
},
rw_ChunkManagerRealistic_calculateRiver = ($this, $x, $y, $st, $biomeHeight, $sample) => {
    let var$6, var$7, var$8, var$9, var$10;
    if (!($st >= 0.0) && !($biomeHeight <= 59.0)) {
        $sample = $sample.data;
        if (isNaN($sample[2]) ? 1 : 0) {
            $sample[2] = ru_CellNoise_border($this.$cell, $sample[0] / 1250.0, $sample[1] / 1250.0, 0.038461538461538464, 1.0);
            var$6 = $this.$perlin;
            var$7 = $x;
            var$8 = Math.fround(Math.fround(var$7) / 12.0);
            var$9 = $y;
            var$10 = Math.fround(Math.fround(var$9) / 12.0);
            $st = Math.fround(59.0 + Math.fround(ru_PerlinNoise_noise2(var$6, var$8, var$10) * 2.0));
            var$6 = $this.$perlin;
            var$7 = Math.fround(Math.fround(var$7) / 8.0);
            var$9 = Math.fround(Math.fround(var$9) / 8.0);
            $sample[3] = Math.fround($st + Math.fround(ru_PerlinNoise_noise2(var$6, var$7, var$9) * 1.5));
        }
        return Math.fround(Math.fround($biomeHeight * Math.fround($sample[2] + 1.0)) + Math.fround($sample[3] * Math.fround( -$sample[2])));
    }
    return $biomeHeight;
},
rw_ChunkManagerRealistic_getRiverStrength1 = ($this, $x, $y) => {
    let var$3, var$4, var$5, var$6, $pY, $pX, var$9;
    var$3 = $x;
    var$4 = Math.fround(var$3);
    var$5 = $this.$perlin;
    var$6 = $y;
    $pY = Math.fround(Math.fround(var$6) / 240.0);
    $pX = Math.fround(var$4 + Math.fround(ru_PerlinNoise_noise1(var$5, $pY) * 220.0));
    var$6 = Math.fround(var$6);
    var$9 = $this.$perlin;
    $pY = Math.fround(Math.fround(var$3) / 240.0);
    return rw_ChunkManagerRealistic_getRiverStrength0($this, $x, $y, $pX, Math.fround(var$6 + Math.fround(ru_PerlinNoise_noise1(var$9, $pY) * 220.0)));
},
rw_ChunkManagerRealistic_getRiverStrength = ($this, $x, $y, $sample) => {
    let var$4, $pX, var$6, var$7, $pY;
    $sample = $sample.data;
    var$4 = $x;
    $pX = Math.fround(var$4);
    var$6 = $this.$perlin;
    var$7 = $y;
    $pY = Math.fround(Math.fround(var$7) / 240.0);
    $pX = Math.fround($pX + Math.fround(ru_PerlinNoise_noise1(var$6, $pY) * 220.0));
    var$7 = Math.fround(var$7);
    var$6 = $this.$perlin;
    $pY = Math.fround(Math.fround(var$4) / 240.0);
    $pY = Math.fround(var$7 + Math.fround(ru_PerlinNoise_noise1(var$6, $pY) * 220.0));
    $sample[0] = $pX;
    $sample[1] = $pY;
    $sample[2] = NaN;
    return rw_ChunkManagerRealistic_getRiverStrength0($this, $x, $y, $pX, $pY);
},
rw_ChunkManagerRealistic_getRiverTunnelStrength = ($this, $x, $y) => {
    let var$3, var$4, var$5, var$6, $warpedY, $warpedX;
    var$3 = $x;
    var$4 = Math.fround(var$3);
    var$5 = $this.$perlin;
    var$6 = $y;
    $warpedY = Math.fround(Math.fround(var$6) / 240.0);
    $warpedX = Math.fround(var$4 + Math.fround(ru_PerlinNoise_noise1(var$5, $warpedY) * 220.0));
    var$6 = Math.fround(var$6);
    var$5 = $this.$perlin;
    $warpedY = Math.fround(Math.fround(var$3) / 240.0);
    $warpedY = Math.fround(var$6 + Math.fround(ru_PerlinNoise_noise1(var$5, $warpedY) * 220.0));
    return Math.fround( -ru_CellNoise_border($this.$cell, $warpedX / 1250.0, $warpedY / 1250.0, 0.0072, 1.0));
},
rw_ChunkManagerRealistic_getRiverJunctionStrength = ($this, $x, $y) => {
    let var$3, var$4, var$5, var$6, $warpedY, $warpedX, var$9, var$10, var$11, var$12, var$13, var$14, var$15, var$16, var$17, var$18;
    var$3 = $x;
    var$4 = Math.fround(var$3);
    var$5 = $this.$perlin;
    var$6 = $y;
    $warpedY = Math.fround(Math.fround(var$6) / 240.0);
    $warpedX = Math.fround(var$4 + Math.fround(ru_PerlinNoise_noise1(var$5, $warpedY) * 220.0));
    var$6 = Math.fround(var$6);
    var$5 = $this.$perlin;
    $warpedY = Math.fround(Math.fround(var$3) / 240.0);
    $warpedY = Math.fround(var$6 + Math.fround(ru_PerlinNoise_noise1(var$5, $warpedY) * 220.0));
    var$5 = $this.$cell;
    var$9 = $warpedX / 1250.0;
    var$10 = $warpedY / 1250.0;
    $y = var$9 > 0.0 ? var$9 | 0 : (var$9 | 0) - 1 | 0;
    var$11 = var$10 > 0.0 ? var$10 | 0 : (var$10 | 0) - 1 | 0;
    var$12 = Infinity;
    var$13 = Infinity;
    var$14 = Infinity;
    var$15 = var$11 - 2 | 0;
    while (var$15 <= (var$11 + 2 | 0)) {
        var$16 = $y - 2 | 0;
        while (var$16 <= ($y + 2 | 0)) {
            var$17 = var$16 + ru_CellNoise_valueNoise2D(var$16, var$15, var$5.$seed);
            var$18 = var$15 + ru_CellNoise_valueNoise2D(var$16, var$15, var$5.$seedOffset);
            var$17 = var$17 - var$9;
            var$18 = var$18 - var$10;
            var$18 = jl_Math_sqrt(var$17 * var$17 + var$18 * var$18) / 1.4142135623730951;
            if (!(var$18 < var$12)) {
                if (var$18 < var$13) {
                    var$17 = var$12;
                    var$12 = var$18;
                    var$18 = var$17;
                } else if (!(var$18 < var$14)) {
                    var$17 = var$13;
                    var$18 = var$12;
                    var$13 = var$14;
                    var$12 = var$17;
                } else {
                    var$17 = var$13;
                    var$14 = var$12;
                    var$13 = var$18;
                    var$12 = var$17;
                    var$18 = var$14;
                }
            }
            var$16 = var$16 + 1 | 0;
            var$14 = var$13;
            var$13 = var$12;
            var$12 = var$18;
        }
        var$15 = var$15 + 1 | 0;
    }
    var$9 = var$14 - var$12;
    return Math.fround( -(!(var$9 < 0.048) ? 0.0 : Math.fround(Math.fround(Math.fround(var$9 / 0.048) - 1.0) * 1.0)));
},
rw_ChunkManagerRealistic_getRiverStrength0 = ($this, $x, $y, $pX, $pY) => {
    let $strength, $coordinates, $localX, $localY, var$9, $blend;
    $strength = rw_ChunkManagerRealistic_getRawRiverStrength0($this, $pX, $pY);
    if (!$this.$continental)
        return $strength;
    $coordinates = ru_ContinentalNoise_getVolcanoVicinityCoordinates($this.$continents, rw_ChunkManagerRealistic_landmassX($x), rw_ChunkManagerRealistic_landmassZ($y));
    if (Long_eq($coordinates, (-9223372036854775808n)))
        return $strength;
    $localX = ru_ContinentalNoise_unpackVolcanoX($coordinates);
    $localY = ru_ContinentalNoise_unpackVolcanoY($coordinates);
    var$9 = Math.fround(jl_Math_sqrt(Math.fround(Math.fround($localX * $localX) + Math.fround($localY * $localY))));
    if (var$9 <= 130.0)
        return jl_Math_max(0.0, $strength);
    $blend = Math.fround((var$9 - 130.0) / 30.0);
    if ($strength < 0.0)
        $strength = Math.fround($strength * $blend);
    return $strength;
},
rw_ChunkManagerRealistic_getRawRiverStrength = ($this, $x, $y) => {
    let $pY, var$4, var$5, var$6, $pX;
    $pY = $x;
    var$4 = Math.fround($pY);
    var$5 = $this.$perlin;
    var$6 = $y;
    $pX = Math.fround(Math.fround(var$6) / 240.0);
    $pX = Math.fround(var$4 + Math.fround(ru_PerlinNoise_noise1(var$5, $pX) * 220.0));
    var$4 = Math.fround(var$6);
    var$5 = $this.$perlin;
    $pY = Math.fround(Math.fround($pY) / 240.0);
    return rw_ChunkManagerRealistic_getRawRiverStrength0($this, $pX, Math.fround(var$4 + Math.fround(ru_PerlinNoise_noise1(var$5, $pY) * 220.0)));
},
rw_ChunkManagerRealistic_getRawRiverStrength0 = ($this, $pX, $pY) => {
    return ru_CellNoise_border($this.$cell, $pX / 1250.0, $pY / 1250.0, 0.16666666666666666, 1.0);
},
rw_ChunkManagerRealistic_landmassX = $x => {
    rc_MigrationConfig_$callClinit();
    return $x + rc_MigrationConfig_landmassOffsetX | 0;
},
rw_ChunkManagerRealistic_landmassZ = $z => {
    rc_MigrationConfig_$callClinit();
    return $z + rc_MigrationConfig_landmassOffsetZ | 0;
},
rw_ChunkManagerRealistic_biomeX = $x => {
    rc_MigrationConfig_$callClinit();
    return $x + rc_MigrationConfig_biomeOffsetX | 0;
},
rw_ChunkManagerRealistic_biomeZ = $z => {
    rc_MigrationConfig_$callClinit();
    return $z + rc_MigrationConfig_biomeOffsetZ | 0;
},
rw_ChunkManagerRealistic_mapRiverCandidates = ($this, $chunkX, $chunkZ) => {
    let $minX, $minZ, $maxX, $maxZ, $d, var$8, var$9, var$10, var$11, var$12, $shiftX, $shiftZ;
    $minX = Infinity;
    $minZ = Infinity;
    $maxX = (-Infinity);
    $maxZ = (-Infinity);
    $d = 0;
    var$8 = $chunkX;
    var$9 = $chunkX + 14 | 0;
    var$10 = $chunkZ;
    var$11 = $chunkZ + 14 | 0;
    while ($d < 16) {
        var$12 = $this.$perlin;
        $shiftX = Math.fround(Math.fround($chunkZ + $d | 0) / 240.0);
        $shiftX = Math.fround(ru_PerlinNoise_noise1(var$12, $shiftX) * 220.0);
        var$12 = $this.$perlin;
        $shiftZ = Math.fround(Math.fround($chunkX + $d | 0) / 240.0);
        $shiftZ = Math.fround(ru_PerlinNoise_noise1(var$12, $shiftZ) * 220.0);
        $minX = jl_Math_min0($minX, Math.fround(Math.fround(var$8) + $shiftX));
        $maxX = jl_Math_max($maxX, Math.fround(Math.fround(var$9) + $shiftX));
        $minZ = jl_Math_min0($minZ, Math.fround(Math.fround(var$10) + $shiftZ));
        $maxZ = jl_Math_max($maxZ, Math.fround(Math.fround(var$11) + $shiftZ));
        $d = $d + 2 | 0;
    }
    return ru_CellNoise_mapRiverCandidates($this.$cell, $minX / 1250.0, $minZ / 1250.0, $maxX / 1250.0, $maxZ / 1250.0);
},
rw_ChunkManagerRealistic_dungeonContinent = $this => {
    return !$this.$continental ? null : $this.$continents;
};
function rw_ChunkGeneratorRealistic() {
    let a = this; jl_Object.call(a);
    a.$rand0 = null;
    a.$mapRand = null;
    a.$worldObj = null;
    a.$cmr = null;
    a.$continental0 = 0;
    a.$perlin0 = null;
    a.$cell0 = null;
    a.$biomesForGeneration = null;
    a.$baseBiomesList = null;
    a.$sampleSize = 8;
    a.$sampleArraySize = 0;
    a.$parabolicSize = 0;
    a.$parabolicArraySize = 0;
    a.$parabolicField = null;
    a.$chunkBlocks = null;
    a.$chunkMetadata = null;
    a.$mix4Src = null;
    a.$biomeData = null;
    a.$mapMountainXs = null;
    a.$mapMountainZs = null;
    a.$mapMountainCount = 0;
    a.$activeBiomeIds = null;
    a.$activeBiomeFlags = null;
    a.$hugeRender = null;
    a.$smallRender = null;
    a.$testHeight = null;
    a.$riverBedHeight = null;
    a.$mountainChainWeight = null;
    a.$mountainChainRiverHost = null;
    a.$riverStrength = null;
    a.$riverSample = null;
    a.$continentValues = null;
    a.$volcanoSurfaceDepth = null;
    a.$mapGenBiomes = null;
    a.$borderNoise0 = null;
    a.$worldSeed = Long_ZERO;
}
let rw_ChunkGeneratorRealistic__init_ = ($this, $world, $manager, $l, $continental, $mapFeatures) => {
    let var$6, $parabolicFieldTotal, $j, $k, $f;
    $this.$sampleSize = 8;
    $this.$chunkBlocks = $rt_createArray(nmb_Block, 65536);
    $this.$chunkMetadata = $rt_createByteArray(65536);
    $this.$mix4Src = $rt_createArray($rt_arraycls($rt_floatcls), 4);
    $this.$mapMountainXs = $rt_createIntArray(441);
    $this.$mapMountainZs = $rt_createIntArray(441);
    $world = new nmw_World;
    $world.$seed1 = $l;
    $this.$worldObj = $world;
    $this.$cmr = $manager;
    $this.$continental0 = $continental;
    $this.$rand0 = aw_JavaRandom__init_($l);
    $this.$mapRand = aw_JavaRandom__init_($l);
    $this.$worldSeed = $l;
    $this.$perlin0 = ru_NoiseSelector_createNoiseGenerator($l);
    $world = ru_CellNoise__init_($l, 0);
    $this.$cell0 = $world;
    $world.$useDistance = 1;
    ru_CanyonColor_$callClinit();
    var$6 = $rt_createIntArray(6).data;
    var$6[0] = 0;
    var$6[1] = 1;
    var$6[2] = 8;
    var$6[3] = 14;
    var$6[4] = 1;
    var$6[5] = 8;
    $manager = ru_NoiseSelector_createNoiseGenerator($l);
    $mapFeatures = 0;
    while ($mapFeatures < 256) {
        $parabolicFieldTotal = Math.fround(Math.fround($mapFeatures) / 10.0);
        $parabolicFieldTotal = Math.fround(3.0 + Math.fround(ru_PerlinNoise_noise1($manager, $parabolicFieldTotal) * 8.0));
        if ($parabolicFieldTotal < 0.0)
            $parabolicFieldTotal = 0.0;
        else if ($parabolicFieldTotal > 5.900000095367432)
            $parabolicFieldTotal = 5.900000095367432;
        ru_CanyonColor_claycolor.data[$mapFeatures] = var$6[$parabolicFieldTotal | 0] << 24 >> 24;
        $mapFeatures = $mapFeatures + 1 | 0;
    }
    $this.$sampleArraySize = 21;
    $this.$parabolicSize = 8;
    $this.$parabolicArraySize = 17;
    $this.$parabolicField = $rt_createFloatArray(289);
    $parabolicFieldTotal = 0.0;
    $j = (-8);
    while (true) {
        $continental = $this.$parabolicSize;
        if ($j > $continental)
            break;
        $k =  -$continental | 0;
        while ($k <= $this.$parabolicSize) {
            $continental = $j * 1 | 0;
            $continental = $rt_imul($continental, $continental);
            $mapFeatures = $k * 1 | 0;
            $f = Math.fround(0.4449999928474426 / Math.fround(jl_Math_sqrt(Math.fround(Math.fround($continental + $rt_imul($mapFeatures, $mapFeatures) | 0) + 0.30000001192092896))));
            var$6 = $this.$parabolicField.data;
            $continental = $this.$parabolicSize;
            var$6[($j + $continental | 0) + $rt_imul($k + $continental | 0, $this.$parabolicArraySize) | 0] = $f;
            $parabolicFieldTotal = Math.fround($parabolicFieldTotal + $f);
            $k = $k + 1 | 0;
        }
        $j = $j + 1 | 0;
    }
    $j = 0;
    while (true) {
        var$6 = $this.$parabolicField.data;
        if ($j >= var$6.length)
            break;
        var$6[$j] = Math.fround(var$6[$j] / $parabolicFieldTotal);
        $j = $j + 1 | 0;
    }
    $this.$baseBiomesList = $rt_createArray(nmwb_BiomeGenBase, 256);
    $continental = $this.$sampleArraySize;
    $this.$biomeData = $rt_createIntArray($rt_imul($continental, $continental));
    $this.$activeBiomeIds = $rt_createIntArray(256);
    $this.$activeBiomeFlags = $rt_createBooleanArray(256);
    $this.$hugeRender = $rt_createFloatMultiArray([256, 81]);
    $this.$smallRender = $rt_createFloatMultiArray([256, 625]);
    $this.$testHeight = $rt_createFloatArray(256);
    $this.$riverBedHeight = $rt_createFloatArray(256);
    $this.$mountainChainWeight = $rt_createFloatArray(256);
    $this.$mountainChainRiverHost = $rt_createFloatArray(256);
    $this.$riverStrength = $rt_createFloatArray(256);
    $this.$riverSample = $rt_createFloatArray(4);
    $this.$continentValues = $rt_createFloatArray(256);
    $this.$volcanoSurfaceDepth = $rt_createByteArray(256);
    $this.$mapGenBiomes = $rt_createFloatArray(258);
    $this.$borderNoise0 = $rt_createFloatArray(256);
    $this.$biomesForGeneration = $rt_createArray(rbr_RealisticBiomeBase, 256);
},
rw_ChunkGeneratorRealistic__init_0 = (var_0, var_1, var_2, var_3, var_4) => {
    let var_5 = new rw_ChunkGeneratorRealistic();
    rw_ChunkGeneratorRealistic__init_(var_5, var_0, var_1, var_2, var_3, var_4);
    return var_5;
},
rw_ChunkGeneratorRealistic_markLavaCaveOpeningBiome = ($this, $chunkX, $chunkZ, $manager) => {
    let $index, var$5, $worldX, $worldZ, $cave;
    $index = 0;
    var$5 = $chunkX * 16 | 0;
    $chunkZ = $chunkZ * 16 | 0;
    while ($index < $this.$baseBiomesList.data.length) {
        $worldX = var$5 + ($index & 15) | 0;
        $worldZ = $chunkZ + ($index >> 4) | 0;
        if (Long_eq(rw_ChunkManagerRealistic_getVolcanoVicinityCoordinates($manager, $worldX, $worldZ), (-9223372036854775808n))) {
            $cave = rw_ChunkManagerRealistic_getLavaCaveCoordinates($manager, $worldX, $worldZ);
            if (Long_ne($cave, (-9223372036854775808n)) && rm_LavaCaveLandmark_isMarkerBiome($this.$perlin0, ru_ContinentalNoise_unpackVolcanoX($cave), ru_ContinentalNoise_unpackVolcanoY($cave)))
                $this.$baseBiomesList.data[$index] = rs_Support_lavaCaveMarkerBiome;
        }
        $index = $index + 1 | 0;
    }
},
rw_ChunkGeneratorRealistic_getNewNoise = ($this, $cmr, $x, $y, $biomes) => {
    return rw_ChunkGeneratorRealistic_getNewNoise0($this, $cmr, $x, $y, $biomes, 1);
},
rw_ChunkGeneratorRealistic_getNewNoise0 = ($this, $cmr, $x, $y, $biomes, $stride) => {
    let $activeBiomeCount, $i, $j, $sampleX, $sampleZ, $sampledBiome, $underlyingBiome, $biomeID, $weights, $addedBlocks, $b, var$17, var$18, $activeBiomeIndex, $lavaBasin, $j_0, $randBiome, $bCount, $bRand, $volcanoHeight, $underlyingHeight, $continent, $ocean, $l, $river, $ashBlend, $k, $noiseBiome, $weight, $biomeHeight, $coordinates, $ashNoise, $volcanicSurface, $caveCoordinates, $uncarvedHeight, $carvedHeight, $fade;
    if ($stride >= 1 && $stride <= 16 && !(16 % $stride | 0)) {
        $this.$mapMountainCount = 0;
        $activeBiomeCount = 0;
        ju_Arrays_fill0($this.$activeBiomeFlags, 0);
        $i = (-8);
        while ($i < 13) {
            $j = (-8);
            while ($j < 13) {
                $sampleX = $x + (($i * 8 | 0) - 8 | 0) | 0;
                $sampleZ = $y + (($j * 8 | 0) - 8 | 0) | 0;
                $sampledBiome = aw_BlendCache_sample($cmr, $sampleX, $sampleZ);
                if (!($sampledBiome instanceof rbro_RealisticBiomeIslandVolcano))
                    $underlyingBiome = $sampledBiome;
                else {
                    $underlyingBiome = rw_ChunkManagerRealistic_getVolcanoUnderlyingBiome($cmr, $sampleX, $sampleZ);
                    if ($underlyingBiome === null)
                        $underlyingBiome = $sampledBiome;
                }
                $biomeID = $underlyingBiome.$biomeID0;
                $this.$biomeData.data[$rt_imul($i + 8 | 0, $this.$sampleArraySize) + ($j + 8 | 0) | 0] = $biomeID;
                $this.$activeBiomeFlags.data[$biomeID] = 1;
                if ($underlyingBiome instanceof rbrl_RealisticBiomeMountainChain) {
                    $weights = $this.$mapMountainXs.data;
                    $addedBlocks = $this.$mapMountainCount;
                    $weights[$addedBlocks] = $sampleX - $x | 0;
                    $weights = $this.$mapMountainZs.data;
                    $this.$mapMountainCount = $addedBlocks + 1 | 0;
                    $weights[$addedBlocks] = $sampleZ - $y | 0;
                }
                $j = $j + 1 | 0;
            }
            $i = $i + 1 | 0;
        }
        $i = 0;
        while (true) {
            $weights = $this.$activeBiomeFlags.data;
            if ($i >= $weights.length)
                break;
            if ($weights[$i]) {
                $weights = $this.$activeBiomeIds.data;
                $j = $activeBiomeCount + 1 | 0;
                $weights[$activeBiomeCount] = $i;
                $activeBiomeCount = $j;
            }
            $i = $i + 1 | 0;
        }
        $i = (-1);
        while ($i < 4) {
            $j = (-1);
            while ($j < 4) {
                $weights = $this.$hugeRender.data[((($i * 2 | 0) + 2 | 0) * 9 | 0) + (($j * 2 | 0) + 2 | 0) | 0];
                aw_BlendWeights_fill($x, $y, $i, $j, $this.$biomeData, $this.$parabolicField, $weights, $this.$activeBiomeIds, $activeBiomeCount);
                $j = $j + 1 | 0;
            }
            $i = $i + 1 | 0;
        }
        $b = null;
        $i = 0;
        while ($i < $activeBiomeCount) {
            $biomeID = $this.$activeBiomeIds.data[$i];
            if ($this.$hugeRender.data[40].data[$biomeID] > 0.949999988079071)
                $b = rbr_RealisticBiomeBase_getBiome($biomeID);
            $i = $i + 1 | 0;
        }
        $i = 0;
        while ($i < 4) {
            $j = 0;
            while ($j < 4) {
                $weights = $this.$mix4Src;
                var$17 = $weights.data;
                var$18 = $this.$hugeRender.data;
                $activeBiomeIndex = $i * 2 | 0;
                $lavaBasin = $activeBiomeIndex * 9 | 0;
                $j_0 = $j * 2 | 0;
                var$17[0] = var$18[$lavaBasin + $j_0 | 0];
                $biomeID = ($activeBiomeIndex + 2 | 0) * 9 | 0;
                var$17[1] = var$18[$biomeID + $j_0 | 0];
                $sampleX = $j_0 + 2 | 0;
                var$17[2] = var$18[$lavaBasin + $sampleX | 0];
                var$17[3] = var$18[$biomeID + $sampleX | 0];
                rw_ChunkGeneratorRealistic_mix4($weights, var$18[(($activeBiomeIndex + 1 | 0) * 9 | 0) + ($j_0 + 1 | 0) | 0], $this.$activeBiomeIds, $activeBiomeCount);
                $j = $j + 1 | 0;
            }
            $i = $i + 1 | 0;
        }
        $i = 0;
        while ($i < 7) {
            $j = 0;
            while ($j < 7) {
                a: {
                    b: {
                        $addedBlocks = $i % 2 | 0;
                        if (!(!$addedBlocks && !($j % 2 | 0))) {
                            if (!$addedBlocks)
                                break b;
                            if (!($j % 2 | 0))
                                break b;
                        }
                        rw_ChunkGeneratorRealistic_copyActiveBiomes($this.$hugeRender.data[(($i + 1 | 0) * 9 | 0) + ($j + 1 | 0) | 0], $this.$smallRender.data[(($i * 4 | 0) * 25 | 0) + ($j * 4 | 0) | 0], $this.$activeBiomeIds, $activeBiomeCount);
                        break a;
                    }
                    $weights = $this.$mix4Src;
                    var$17 = $weights.data;
                    var$18 = $this.$hugeRender.data;
                    $activeBiomeIndex = $i * 9 | 0;
                    $lavaBasin = $j + 1 | 0;
                    var$17[0] = var$18[$activeBiomeIndex + $lavaBasin | 0];
                    $activeBiomeIndex = ($i + 1 | 0) * 9 | 0;
                    var$17[1] = var$18[$activeBiomeIndex + $j | 0];
                    var$17[2] = var$18[$activeBiomeIndex + ($j + 2 | 0) | 0];
                    var$17[3] = var$18[(($i + 2 | 0) * 9 | 0) + $lavaBasin | 0];
                    rw_ChunkGeneratorRealistic_mix4($weights, $this.$smallRender.data[(($i * 4 | 0) * 25 | 0) + ($j * 4 | 0) | 0], $this.$activeBiomeIds, $activeBiomeCount);
                }
                $j = $j + 1 | 0;
            }
            $i = $i + 1 | 0;
        }
        $i = 0;
        while ($i < 6) {
            $j = 0;
            while ($j < 6) {
                $weights = $this.$mix4Src;
                var$17 = $weights.data;
                var$18 = $this.$smallRender.data;
                $activeBiomeIndex = $i * 4 | 0;
                $lavaBasin = $activeBiomeIndex * 25 | 0;
                $j_0 = $j * 4 | 0;
                var$17[0] = var$18[$lavaBasin + $j_0 | 0];
                $biomeID = ($activeBiomeIndex + 4 | 0) * 25 | 0;
                var$17[1] = var$18[$biomeID + $j_0 | 0];
                $sampleX = $j_0 + 4 | 0;
                var$17[2] = var$18[$lavaBasin + $sampleX | 0];
                var$17[3] = var$18[$biomeID + $sampleX | 0];
                rw_ChunkGeneratorRealistic_mix4($weights, var$18[(($activeBiomeIndex + 2 | 0) * 25 | 0) + ($j_0 + 2 | 0) | 0], $this.$activeBiomeIds, $activeBiomeCount);
                $j = $j + 1 | 0;
            }
            $i = $i + 1 | 0;
        }
        $i = 0;
        while ($i < 11) {
            $j = 0;
            while ($j < 11) {
                $addedBlocks = $i % 2 | 0;
                if (!(!$addedBlocks && !($j % 2 | 0)) && !($addedBlocks && ($j % 2 | 0))) {
                    $weights = $this.$mix4Src;
                    var$17 = $weights.data;
                    var$18 = $this.$smallRender.data;
                    $activeBiomeIndex = $i * 2 | 0;
                    $lavaBasin = $activeBiomeIndex * 25 | 0;
                    $j_0 = $j * 2 | 0;
                    $biomeID = $j_0 + 2 | 0;
                    var$17[0] = var$18[$lavaBasin + $biomeID | 0];
                    $lavaBasin = ($activeBiomeIndex + 2 | 0) * 25 | 0;
                    var$17[1] = var$18[$lavaBasin + $j_0 | 0];
                    var$17[2] = var$18[$lavaBasin + ($j_0 + 4 | 0) | 0];
                    var$17[3] = var$18[(($activeBiomeIndex + 4 | 0) * 25 | 0) + $biomeID | 0];
                    rw_ChunkGeneratorRealistic_mix4($weights, var$18[$lavaBasin + $biomeID | 0], $this.$activeBiomeIds, $activeBiomeCount);
                }
                $j = $j + 1 | 0;
            }
            $i = $i + 1 | 0;
        }
        $i = 0;
        while ($i < 9) {
            $j_0 = 0;
            while ($j_0 < 9) {
                $weights = $this.$mix4Src;
                var$17 = $weights.data;
                var$18 = $this.$smallRender.data;
                $activeBiomeIndex = $i * 2 | 0;
                $lavaBasin = ($activeBiomeIndex + 2 | 0) * 25 | 0;
                $biomeID = $j_0 * 2 | 0;
                $j = $biomeID + 2 | 0;
                var$17[0] = var$18[$lavaBasin + $j | 0];
                $sampleX = ($activeBiomeIndex + 4 | 0) * 25 | 0;
                var$17[1] = var$18[$sampleX + $j | 0];
                $addedBlocks = $biomeID + 4 | 0;
                var$17[2] = var$18[$lavaBasin + $addedBlocks | 0];
                var$17[3] = var$18[$sampleX + $addedBlocks | 0];
                rw_ChunkGeneratorRealistic_mix4($weights, var$18[(($activeBiomeIndex + 3 | 0) * 25 | 0) + ($biomeID + 3 | 0) | 0], $this.$activeBiomeIds, $activeBiomeCount);
                $j_0 = $j_0 + 1 | 0;
            }
            $i = $i + 1 | 0;
        }
        $i = 0;
        while ($i < 16) {
            $j = 0;
            while ($j < 16) {
                $addedBlocks = $i % 2 | 0;
                if (!(!$addedBlocks && !($j % 2 | 0)) && !($addedBlocks && ($j % 2 | 0))) {
                    $weights = $this.$mix4Src;
                    var$17 = $weights.data;
                    var$18 = $this.$smallRender.data;
                    $activeBiomeIndex = ($i + 3 | 0) * 25 | 0;
                    $lavaBasin = $j + 4 | 0;
                    var$17[0] = var$18[$activeBiomeIndex + $lavaBasin | 0];
                    $activeBiomeIndex = ($i + 4 | 0) * 25 | 0;
                    var$17[1] = var$18[$activeBiomeIndex + ($j + 3 | 0) | 0];
                    var$17[2] = var$18[$activeBiomeIndex + ($j + 5 | 0) | 0];
                    var$17[3] = var$18[(($i + 5 | 0) * 25 | 0) + $lavaBasin | 0];
                    rw_ChunkGeneratorRealistic_mix4($weights, var$18[$activeBiomeIndex + $lavaBasin | 0], $this.$activeBiomeIds, $activeBiomeCount);
                }
                $j = $j + 1 | 0;
            }
            $i = $i + 1 | 0;
        }
        $randBiome = 1;
        $bCount = 0.0;
        $bRand = 0.0;
        if ($b !== null) {
            $randBiome = 0;
            $i = 0;
            while ($i < 256) {
                $biomes.data[$i] = $b;
                $i = $i + 1 | 0;
            }
        }
        $sampleZ = 0;
        while ($sampleZ < 16) {
            $j_0 = 0;
            while ($j_0 < 16) {
                if ($randBiome) {
                    $bCount = 0.0;
                    $b = $this.$perlin0;
                    $volcanoHeight = Math.fround(Math.fround($x + $sampleZ | 0) / 15.0);
                    $underlyingHeight = Math.fround(Math.fround($y + $j_0 | 0) / 15.0);
                    $bRand = Math.fround(0.5 + ru_PerlinNoise_noise2($b, $volcanoHeight, $underlyingHeight));
                    if ($bRand < 0.0)
                        $bRand = 0.0;
                    else if ($bRand > 0.9999899864196777)
                        $bRand = 0.9999899864196777;
                }
                if (!$this.$continental0) {
                    $continent = Infinity;
                    $this.$continentValues.data[($sampleZ * 16 | 0) + $j_0 | 0] = Infinity;
                    $ocean = rw_ChunkManagerRealistic_getTerrainOceanValue0($cmr, $x + $sampleZ | 0, $y + $j_0 | 0);
                } else {
                    $continent = rw_ChunkManagerRealistic_getContinentValue($cmr, $x + $sampleZ | 0, $y + $j_0 | 0);
                    $this.$continentValues.data[($sampleZ * 16 | 0) + $j_0 | 0] = $continent;
                    $ocean = rw_ChunkManagerRealistic_getTerrainOceanValue($cmr, $continent);
                }
                $l = (($sampleZ + 4 | 0) * 25 | 0) + ($j_0 + 4 | 0) | 0;
                $weights = $this.$testHeight.data;
                $biomeID = ($sampleZ * 16 | 0) + $j_0 | 0;
                $weights[$biomeID] = 0.0;
                $this.$mountainChainWeight.data[$biomeID] = 0.0;
                $weights = $this.$volcanoSurfaceDepth.data;
                $sampleX = ($j_0 * 16 | 0) + $sampleZ | 0;
                $weights[$sampleX] = 0;
                $i = $x + $sampleZ | 0;
                $j = $y + $j_0 | 0;
                $river = rw_ChunkManagerRealistic_getRiverStrength($cmr, $i, $j, $this.$riverSample);
                $this.$riverStrength.data[$biomeID] = $river;
                $addedBlocks = $rt_compare($l, 312);
                if (!$addedBlocks) {
                    $weights = $this.$mapGenBiomes.data;
                    $weights[256] = $ocean;
                    $weights[257] = $river;
                }
                $activeBiomeIndex = 0;
                $ashBlend = $river + 1.0;
                while ($activeBiomeIndex < $activeBiomeCount) {
                    $k = $this.$activeBiomeIds.data[$activeBiomeIndex];
                    $weights = $this.$smallRender.data;
                    if ($weights[$l].data[$k] > 0.0) {
                        if ($randBiome && $bCount <= 1.0) {
                            $bCount = Math.fround($bCount + $weights[$l].data[$k]);
                            if ($bCount > $bRand) {
                                $biomes.data[$sampleX] = rbr_RealisticBiomeBase_getBiome($k);
                                $bCount = 2.0;
                            }
                        }
                        if (!$addedBlocks)
                            $this.$mapGenBiomes.data[$k] = $this.$smallRender.data[312].data[$k];
                        $noiseBiome = rbr_RealisticBiomeBase_getBiome($k);
                        $weight = $this.$smallRender.data[$l].data[$k];
                        $biomeHeight = $noiseBiome.$rNoise0($this.$perlin0, $this.$cell0, $i, $j, $ocean, $weight, Math.fround($ashBlend), $continent);
                        $weights = $this.$testHeight.data;
                        $weights[$biomeID] = Math.fround($weights[$biomeID] + Math.fround($biomeHeight * $weight));
                        if ($noiseBiome instanceof rbrl_RealisticBiomeMountainChain) {
                            $weights = $this.$mountainChainWeight.data;
                            $weights[$biomeID] = Math.fround($weights[$biomeID] + $weight);
                        }
                    }
                    $activeBiomeIndex = $activeBiomeIndex + 1 | 0;
                }
                $this.$mountainChainRiverHost.data[$biomeID] = jl_Math_max($this.$mountainChainWeight.data[$biomeID], rw_ChunkGeneratorRealistic_nearbyMountainChainInfluence($this, $sampleZ, $j_0));
                if (rs_Support_volcanoIsland instanceof rbro_RealisticBiomeIslandVolcano) {
                    $coordinates = rw_ChunkManagerRealistic_getVolcanoVicinityCoordinates($cmr, $i, $j);
                    if (Long_ne($coordinates, (-9223372036854775808n))) {
                        c: {
                            d: {
                                $underlyingHeight = $this.$testHeight.data[$biomeID];
                                $volcanoHeight = rbro_RealisticBiomeIslandVolcano_rNoiseAt(rs_Support_volcanoIsland, $this.$perlin0, ru_ContinentalNoise_unpackVolcanoX($coordinates), ru_ContinentalNoise_unpackVolcanoY($coordinates), rw_ChunkManagerRealistic_getVolcanoBaseHeight($cmr, $i, $j), $underlyingHeight);
                                $this.$testHeight.data[$biomeID] = $volcanoHeight;
                                $addedBlocks = ($volcanoHeight | 0) - ($underlyingHeight | 0) | 0;
                                $lavaBasin = rbro_RealisticBiomeIslandVolcano_isInsideLavaFill(rs_Support_volcanoIsland, $this.$perlin0, ru_ContinentalNoise_unpackVolcanoX($coordinates), ru_ContinentalNoise_unpackVolcanoY($coordinates));
                                $ashBlend = jl_Math_max(0.0, jl_Math_min0(1.0, Math.fround(Math.fround(Math.fround($addedBlocks) - 1.0) / 4.0)));
                                $b = $this.$perlin0;
                                $biomeHeight = Math.fround(Math.fround($i) / 12.0);
                                $weight = Math.fround(Math.fround($j) / 12.0);
                                $ashNoise = jl_Math_max(0.0, jl_Math_min0(1.0, Math.fround(0.5 + Math.fround(ru_PerlinNoise_noise2($b, $biomeHeight, $weight) * 0.5))));
                                if ($addedBlocks < 5) {
                                    if ($addedBlocks <= 0)
                                        break d;
                                    if (!($ashBlend > $ashNoise))
                                        break d;
                                }
                                $volcanicSurface = 1;
                                break c;
                            }
                            $volcanicSurface = 0;
                        }
                        if (!(!$volcanicSurface && !$lavaBasin) && Long_ne(rw_ChunkManagerRealistic_getVolcanoCoordinates($cmr, $i, $j), (-9223372036854775808n))) {
                            $biomes.data[$sampleX] = rs_Support_volcanoIsland;
                            $weights = $this.$volcanoSurfaceDepth;
                            $weights.data[$sampleX] = ($lavaBasin ? 6 : jl_Math_min(127, $addedBlocks)) << 24 >> 24;
                        }
                    }
                }
                if ($this.$continental0 && Long_eq(rw_ChunkManagerRealistic_getVolcanoVicinityCoordinates($cmr, $i, $j), (-9223372036854775808n))) {
                    $caveCoordinates = rw_ChunkManagerRealistic_getLavaCaveCoordinates($cmr, $i, $j);
                    if (Long_ne($caveCoordinates, (-9223372036854775808n)))
                        $this.$testHeight.data[$biomeID] = rm_LavaCaveLandmark_surfaceHeight($this.$perlin0, ru_ContinentalNoise_unpackVolcanoX($caveCoordinates), ru_ContinentalNoise_unpackVolcanoY($caveCoordinates), $this.$testHeight.data[$biomeID]);
                }
                $uncarvedHeight = $this.$testHeight.data[$biomeID];
                $carvedHeight = rw_ChunkManagerRealistic_calculateRiver($cmr, $i, $j, $river, $uncarvedHeight, $this.$riverSample);
                $this.$riverBedHeight.data[$biomeID] = $carvedHeight;
                $fade = jl_Math_max(0.0, jl_Math_min0(1.0, Math.fround(Math.fround($this.$mountainChainWeight.data[$biomeID] - 0.3499999940395355) / 0.6499999761581421)));
                $river = Math.fround(Math.fround($fade * $fade) * Math.fround(3.0 - Math.fround(2.0 * $fade)));
                $this.$testHeight.data[$biomeID] = Math.fround($carvedHeight + Math.fround(Math.fround($uncarvedHeight - $carvedHeight) * $river));
                $j_0 = $j_0 + $stride | 0;
            }
            $sampleZ = $sampleZ + $stride | 0;
        }
        return $this.$testHeight;
    }
    $rt_throw(jl_IllegalArgumentException__init_($rt_s(102)));
},
rw_ChunkGeneratorRealistic_carveMountainChainRivers = ($this, $chunkX, $chunkZ, $carver) => {
    let $localZ, var$5, $localX, $terrainIndex, $mountainWeight, $worldX, $worldZ, $tunnel, $junction, $surface, $mountainHost, $tunnelStrength, $tunnelCurve, $tunnelFloor, $tunnelCeiling, $overheadHost, $chamberStrength, $chamberCurve, $blockY, $openingBottom;
    $localZ = 0;
    var$5 = $chunkX * 16 | 0;
    $chunkZ = $chunkZ * 16 | 0;
    while ($localZ < 16) {
        $localX = 0;
        while ($localX < 16) {
            a: {
                $terrainIndex = ($localX * 16 | 0) + $localZ | 0;
                $mountainWeight = $this.$mountainChainRiverHost.data[$terrainIndex];
                if (!($mountainWeight <= 0.10000000149011612)) {
                    $worldX = var$5 + $localX | 0;
                    $worldZ = $chunkZ + $localZ | 0;
                    $tunnel = rw_ChunkManagerRealistic_getRiverTunnelStrength($this.$cmr, $worldX, $worldZ);
                    $junction = rw_ChunkManagerRealistic_getRiverJunctionStrength($this.$cmr, $worldX, $worldZ);
                    if (!($tunnel <= 0.0 && $junction <= 0.0)) {
                        $surface = jl_Math_min(255, $this.$testHeight.data[$terrainIndex] | 0);
                        $mountainHost = rw_ChunkGeneratorRealistic_smoothstep(Math.fround(Math.fround($mountainWeight - 0.10000000149011612) / 0.4000000059604645));
                        $tunnelStrength = Math.fround($tunnel * $mountainHost);
                        $tunnelCurve = Math.fround(jl_Math_sqrt(jl_Math_max(0.0, Math.fround($tunnelStrength * Math.fround(2.0 - $tunnelStrength)))));
                        $tunnelFloor = jl_Math_min(jl_Math_min(62, (jl_Math_floor($this.$riverBedHeight.data[$terrainIndex]) | 0) + 1 | 0), 62 - jl_Math_round(Math.fround($tunnelCurve * 4.0)) | 0);
                        $tunnelCeiling = 62 + jl_Math_round(Math.fround($tunnelCurve * 11.0)) | 0;
                        $overheadHost = rw_ChunkGeneratorRealistic_smoothstep(Math.fround(Math.fround(Math.fround($surface) - 76.0) / 24.0));
                        $chamberStrength = Math.fround(Math.fround($junction * $mountainHost) * $overheadHost);
                        if ($chamberStrength > 0.0) {
                            $chamberCurve = Math.fround(jl_Math_sqrt($chamberStrength));
                            $tunnelFloor = jl_Math_min($tunnelFloor, 63 - jl_Math_round(Math.fround($chamberCurve * 23.0)) | 0);
                            $tunnelCeiling = jl_Math_max0(jl_Math_min(jl_Math_max0($tunnelCeiling, 63 + jl_Math_round(Math.fround($chamberCurve * 42.0)) | 0), $surface - 10 | 0), $tunnelCeiling);
                        }
                        $blockY = jl_Math_max0(1, $tunnelFloor);
                        while ($blockY <= jl_Math_min(255, $tunnelCeiling)) {
                            $carver.$carve($localX, $localZ, $blockY);
                            $blockY = $blockY + 1 | 0;
                        }
                        if ($chamberStrength > 0.699999988079071 && $surface > $tunnelCeiling) {
                            $openingBottom = jl_Math_max0($tunnelCeiling + 1 | 0, 63);
                            $terrainIndex = $surface - $openingBottom | 0;
                            $blockY = $openingBottom;
                            while (true) {
                                if ($blockY > $surface)
                                    break a;
                                if ($chamberStrength >= Math.fround(0.699999988079071 + Math.fround(Math.fround(Math.fround($blockY - $openingBottom | 0) / Math.fround(jl_Math_max0(1, $terrainIndex))) * 0.15000000596046448)))
                                    $carver.$carve($localX, $localZ, $blockY);
                                $blockY = $blockY + 1 | 0;
                            }
                        }
                    }
                }
            }
            $localX = $localX + 1 | 0;
        }
        $localZ = $localZ + 1 | 0;
    }
},
rw_ChunkGeneratorRealistic_smoothstep = $value => {
    $value = jl_Math_max(0.0, jl_Math_min0(1.0, $value));
    return Math.fround(Math.fround($value * $value) * Math.fround(3.0 - Math.fround(2.0 * $value)));
},
rw_ChunkGeneratorRealistic_setRiverCaveBlock = ($blocks, $metadata, $localX, $localZ, $blockY) => {
    let $index, var$7;
    $index = ((($localX * 16 | 0) + $localZ | 0) * 256 | 0) + $blockY | 0;
    if ($blockY > 62) {
        nmi_Blocks_$callClinit();
        var$7 = nmi_Blocks_air;
    } else {
        nmi_Blocks_$callClinit();
        var$7 = nmi_Blocks_water;
    }
    $metadata = $metadata.data;
    $blocks.data[$index] = var$7;
    $metadata[$index] = 0;
},
rw_ChunkGeneratorRealistic_copyActiveBiomes = ($source, $result, $activeBiomeIds, $activeBiomeCount) => {
    let $i, var$6, var$7, $biomeID;
    $i = 0;
    while ($i < $activeBiomeCount) {
        var$6 = $result.data;
        var$7 = $source.data;
        $biomeID = $activeBiomeIds.data[$i];
        var$6[$biomeID] = var$7[$biomeID];
        $i = $i + 1 | 0;
    }
},
rw_ChunkGeneratorRealistic_mix4 = ($ingredients, $result, $activeBiomeIds, $activeBiomeCount) => {
    let $first, $second, $third, $fourth, $i, var$10, var$11, var$12, var$13, var$14, $biomeID;
    $ingredients = $ingredients.data;
    $first = $ingredients[0];
    $second = $ingredients[1];
    $third = $ingredients[2];
    $fourth = $ingredients[3];
    $i = 0;
    while ($i < $activeBiomeCount) {
        var$10 = $activeBiomeIds.data;
        var$11 = $first.data;
        var$12 = $second.data;
        var$13 = $third.data;
        var$14 = $fourth.data;
        $ingredients = $result.data;
        $biomeID = var$10[$i];
        $ingredients[$biomeID] = Math.fround(Math.fround(Math.fround(Math.fround(var$11[$biomeID] + var$12[$biomeID]) + var$13[$biomeID]) + var$14[$biomeID]) * 0.25);
        $i = $i + 1 | 0;
    }
},
rw_ChunkGeneratorRealistic_replaceBlocksForBiome = ($this, $cx, $cy, $blocks, $metadata, $biomes, $base, $n) => {
    let $i, var$9, var$10, $j, var$12, $biome, var$14, $river, $blockX, $blockY, $inland, var$19, var$20, var$21, $coordinates, $actualBiome, $underlyingBiome, $localX, $localZ, $baseHeight, $addedBlocks, var$29, var$30, var$31, var$32, var$33, var$34;
    $i = 0;
    var$9 = $cx * 16 | 0;
    var$10 = $cy * 16 | 0;
    while ($i < 16) {
        $j = 0;
        while ($j < 16) {
            var$12 = $biomes.data;
            $cy = ($i * 16 | 0) + $j | 0;
            $biome = var$12[$cy];
            var$12 = $this.$riverStrength.data;
            var$14 = ($j * 16 | 0) + $i | 0;
            $river = Math.fround( -var$12[var$14]);
            $blockX = var$9 + $j | 0;
            $blockY = var$10 + $i | 0;
            $inland = !($this.$continentValues.data[var$14] >= 24.0) ? 0 : 1;
            if ($inland && $river > 0.05000000074505806) {
                var$19 = $this.$perlin0;
                var$20 = Math.fround(Math.fround($blockX) / 10.0);
                var$21 = Math.fround(Math.fround($blockY) / 10.0);
                if (Math.fround($river + Math.fround(ru_PerlinNoise_noise2(var$19, var$20, var$21) * 0.15000000596046448)) > 0.800000011920929)
                    $base.data[$cy] = $biome.$riverBiome;
            }
            if (!($biome instanceof rbro_RealisticBiomeIslandVolcano))
                $biome.$rReplace($blocks, $metadata, $blockX, $blockY, $i, $j, (-1), $this.$worldObj, $this.$rand0, $this.$perlin0, $this.$cell0, $n, $river, $base);
            else {
                $coordinates = rw_ChunkManagerRealistic_getVolcanoCoordinates($this.$cmr, $blockX, $blockY);
                if (Long_eq($coordinates, (-9223372036854775808n))) {
                    $actualBiome = rw_ChunkManagerRealistic_getBiomeDataAt($this.$cmr, $blockX, $blockY);
                    if ($actualBiome === $biome)
                        $actualBiome = rw_ChunkManagerRealistic_getVolcanoUnderlyingBiome($this.$cmr, $blockX, $blockY);
                    if ($actualBiome !== null)
                        $biome = $actualBiome;
                    $base.data[$cy] = $biome.$baseBiome;
                    $biome.$rReplace($blocks, $metadata, $blockX, $blockY, $i, $j, (-1), $this.$worldObj, $this.$rand0, $this.$perlin0, $this.$cell0, $n, $river, $base);
                } else {
                    $underlyingBiome = rw_ChunkManagerRealistic_getVolcanoUnderlyingBiome($this.$cmr, $blockX, $blockY);
                    $localX = ru_ContinentalNoise_unpackVolcanoX($coordinates);
                    $localZ = ru_ContinentalNoise_unpackVolcanoY($coordinates);
                    $baseHeight = rw_ChunkManagerRealistic_getVolcanoBaseHeight($this.$cmr, $blockX, $blockY);
                    $addedBlocks = $this.$volcanoSurfaceDepth.data[$cy] & 255;
                    if ($addedBlocks <= 0 && $underlyingBiome !== null) {
                        $base.data[$cy] = $underlyingBiome.$baseBiome;
                        $underlyingBiome.$rReplace($blocks, $metadata, $blockX, $blockY, $i, $j, (-1), $this.$worldObj, $this.$rand0, $this.$perlin0, $this.$cell0, $n, $river, $base);
                    } else {
                        var$19 = $biome;
                        $biome = $this.$worldObj;
                        var$29 = $this.$rand0;
                        $underlyingBiome = $this.$perlin0;
                        var$30 = $this.$cell0;
                        var$31 = $this.$cmr;
                        var$32 = rw_ChunkManagerRealistic_getVolcanoUnderlyingBiome(var$31, $blockX, $blockY);
                        if (var$32 === null)
                            var$21 = 63.0;
                        else {
                            var$33 = rw_ChunkManagerRealistic_getContinentValue(var$31, $blockX, $blockY);
                            var$34 = rw_ChunkManagerRealistic_getRawRiverStrength(var$31, $blockX, $blockY);
                            var$21 = rw_ChunkManagerRealistic_calculateRiver0(var$31, $blockX, $blockY, var$34, var$32.$rNoise0(var$31.$perlin, var$31.$cell, $blockX, $blockY, rw_ChunkManagerRealistic_getTerrainOceanValue(var$31, var$33), 1.0, Math.fround(var$34 + 1.0), var$33));
                        }
                        rbro_RealisticBiomeIslandVolcano_rReplaceAt(var$19, $blocks, $metadata, $blockX, $blockY, $i, $j, (-1), $biome, var$29, $underlyingBiome, var$30, $n, $river, $base, $localX, $localZ, $baseHeight, var$21, jl_Math_max0(1, $addedBlocks));
                    }
                }
            }
            var$12 = $blocks.data;
            $cx = var$14 * 256 | 0;
            nmi_Blocks_$callClinit();
            var$12[$cx] = nmi_Blocks_bedrock;
            var$12[$cx + aw_JavaRandom_nextInt($this.$rand0, 2) | 0] = nmi_Blocks_bedrock;
            var$12[$cx + aw_JavaRandom_nextInt($this.$rand0, 3) | 0] = nmi_Blocks_bedrock;
            var$12[$cx + aw_JavaRandom_nextInt($this.$rand0, 4) | 0] = nmi_Blocks_bedrock;
            var$12[$cx + aw_JavaRandom_nextInt($this.$rand0, 5) | 0] = nmi_Blocks_bedrock;
            $j = $j + 1 | 0;
        }
        $i = $i + 1 | 0;
    }
},
rw_ChunkGeneratorRealistic_mapBiomeIds = ($this, $cmr, $x, $y, $result, $stride, $offsetX, $offsetZ) => {
    let $plan, $mapHasLegacyVolcano, $activeBiomeCount, $i, $j, $sampleX, $sampleZ, $sampledBiome, $underlyingBiome, $biomeID, var$18, $l, $b, $node, $activeBiomeIndex, var$23, var$24, var$25, $k, $randBiome, $worldX, $worldZ, $continent, var$31, $river, $dune, $base, var$35, $cave;
    $plan = aw_MapBlendPlan_get($stride, $offsetX, $offsetZ);
    $this.$mapMountainCount = 0;
    $mapHasLegacyVolcano = 0;
    $activeBiomeCount = 0;
    ju_Arrays_fill0($this.$activeBiomeFlags, 0);
    $i = (-8);
    while ($i < 13) {
        $j = (-8);
        while ($j < 13) {
            $sampleX = $x + (($i * 8 | 0) - 8 | 0) | 0;
            $sampleZ = $y + (($j * 8 | 0) - 8 | 0) | 0;
            $sampledBiome = aw_BlendCache_sample($cmr, $sampleX, $sampleZ);
            if (!($sampledBiome instanceof rbro_RealisticBiomeIslandVolcano))
                $underlyingBiome = $sampledBiome;
            else {
                $underlyingBiome = rw_ChunkManagerRealistic_getVolcanoUnderlyingBiome($cmr, $sampleX, $sampleZ);
                if ($underlyingBiome === null)
                    $underlyingBiome = $sampledBiome;
            }
            $biomeID = $underlyingBiome.$biomeID0;
            $this.$biomeData.data[$rt_imul($i + 8 | 0, $this.$sampleArraySize) + ($j + 8 | 0) | 0] = $biomeID;
            $this.$activeBiomeFlags.data[$biomeID] = 1;
            if ($underlyingBiome instanceof rbro_RealisticBiomeIslandTropical)
                $mapHasLegacyVolcano = 1;
            if ($underlyingBiome instanceof rbrl_RealisticBiomeMountainChain) {
                var$18 = $this.$mapMountainXs.data;
                $l = $this.$mapMountainCount;
                var$18[$l] = $sampleX - $x | 0;
                var$18 = $this.$mapMountainZs.data;
                $this.$mapMountainCount = $l + 1 | 0;
                var$18[$l] = $sampleZ - $y | 0;
            }
            $j = $j + 1 | 0;
        }
        $i = $i + 1 | 0;
    }
    $i = 0;
    while (true) {
        var$18 = $this.$activeBiomeFlags.data;
        if ($i >= var$18.length)
            break;
        if (var$18[$i]) {
            var$18 = $this.$activeBiomeIds.data;
            $l = $activeBiomeCount + 1 | 0;
            var$18[$activeBiomeCount] = $i;
            $activeBiomeCount = $l;
        }
        $i = $i + 1 | 0;
    }
    aw_BlendWeights_fill($x, $y, 1, 1, $this.$biomeData, $this.$parabolicField, $this.$hugeRender.data[40], $this.$activeBiomeIds, $activeBiomeCount);
    $b = null;
    $l = 0;
    while ($l < $activeBiomeCount) {
        $biomeID = $this.$activeBiomeIds.data[$l];
        if ($this.$hugeRender.data[40].data[$biomeID] > 0.949999988079071)
            $b = rbr_RealisticBiomeBase_getBiome($biomeID);
        $l = $l + 1 | 0;
    }
    a: {
        if (!($b !== null && aw_MapBiomeSafety_canSkipSurface($b))) {
            $i = (-1);
            while ($i < 4) {
                $j = (-1);
                while ($j < 4) {
                    $node = (((($i * 2 | 0) + 2 | 0) * 9 | 0) + ($j * 2 | 0) | 0) + 2 | 0;
                    if ($node != 40 && $plan.$huge0.data[$node])
                        aw_BlendWeights_fill($x, $y, $i, $j, $this.$biomeData, $this.$parabolicField, $this.$hugeRender.data[$node], $this.$activeBiomeIds, $activeBiomeCount);
                    $j = $j + 1 | 0;
                }
                $i = $i + 1 | 0;
            }
            $activeBiomeIndex = 0;
            while ($activeBiomeIndex < 4) {
                $j = 0;
                while ($j < 4) {
                    var$23 = $this.$mix4Src;
                    var$24 = var$23.data;
                    var$25 = $this.$hugeRender.data;
                    $k = $activeBiomeIndex * 2 | 0;
                    $l = $k * 9 | 0;
                    $biomeID = $j * 2 | 0;
                    var$24[0] = var$25[$l + $biomeID | 0];
                    $randBiome = ($k + 2 | 0) * 9 | 0;
                    var$24[1] = var$25[$randBiome + $biomeID | 0];
                    $i = $biomeID + 2 | 0;
                    var$24[2] = var$25[$l + $i | 0];
                    var$24[3] = var$25[$randBiome + $i | 0];
                    var$18 = $plan.$huge0.data;
                    $i = (($k + 1 | 0) * 9 | 0) + ($biomeID + 1 | 0) | 0;
                    if (var$18[$i])
                        rw_ChunkGeneratorRealistic_mix4(var$23, var$25[$i], $this.$activeBiomeIds, $activeBiomeCount);
                    $j = $j + 1 | 0;
                }
                $activeBiomeIndex = $activeBiomeIndex + 1 | 0;
            }
            $biomeID = 0;
            while ($biomeID < 7) {
                $j = 0;
                while ($j < 7) {
                    b: {
                        c: {
                            $i = $biomeID % 2 | 0;
                            if (!(!$i && !($j % 2 | 0))) {
                                if (!$i)
                                    break c;
                                if (!($j % 2 | 0))
                                    break c;
                            }
                            var$18 = $plan.$small1.data;
                            $i = (($biomeID * 4 | 0) * 25 | 0) + ($j * 4 | 0) | 0;
                            if (!var$18[$i])
                                break b;
                            rw_ChunkGeneratorRealistic_copyActiveBiomes($this.$hugeRender.data[(($biomeID + 1 | 0) * 9 | 0) + ($j + 1 | 0) | 0], $this.$smallRender.data[$i], $this.$activeBiomeIds, $activeBiomeCount);
                            break b;
                        }
                        var$18 = $this.$mix4Src;
                        var$24 = var$18.data;
                        var$25 = $this.$hugeRender.data;
                        $l = $biomeID * 9 | 0;
                        $activeBiomeIndex = $j + 1 | 0;
                        var$24[0] = var$25[$l + $activeBiomeIndex | 0];
                        $l = ($biomeID + 1 | 0) * 9 | 0;
                        var$24[1] = var$25[$l + $j | 0];
                        var$24[2] = var$25[$l + ($j + 2 | 0) | 0];
                        var$24[3] = var$25[(($biomeID + 2 | 0) * 9 | 0) + $activeBiomeIndex | 0];
                        var$25 = $plan.$small1.data;
                        $i = (($biomeID * 4 | 0) * 25 | 0) + ($j * 4 | 0) | 0;
                        if (var$25[$i])
                            rw_ChunkGeneratorRealistic_mix4(var$18, $this.$smallRender.data[$i], $this.$activeBiomeIds, $activeBiomeCount);
                    }
                    $j = $j + 1 | 0;
                }
                $biomeID = $biomeID + 1 | 0;
            }
            $activeBiomeIndex = 0;
            while ($activeBiomeIndex < 6) {
                $j = 0;
                while ($j < 6) {
                    var$23 = $this.$mix4Src;
                    var$24 = var$23.data;
                    var$25 = $this.$smallRender.data;
                    $k = $activeBiomeIndex * 4 | 0;
                    $l = $k * 25 | 0;
                    $biomeID = $j * 4 | 0;
                    var$24[0] = var$25[$l + $biomeID | 0];
                    $randBiome = ($k + 4 | 0) * 25 | 0;
                    var$24[1] = var$25[$randBiome + $biomeID | 0];
                    $i = $biomeID + 4 | 0;
                    var$24[2] = var$25[$l + $i | 0];
                    var$24[3] = var$25[$randBiome + $i | 0];
                    var$18 = $plan.$small1.data;
                    $i = (($k + 2 | 0) * 25 | 0) + ($biomeID + 2 | 0) | 0;
                    if (var$18[$i])
                        rw_ChunkGeneratorRealistic_mix4(var$23, var$25[$i], $this.$activeBiomeIds, $activeBiomeCount);
                    $j = $j + 1 | 0;
                }
                $activeBiomeIndex = $activeBiomeIndex + 1 | 0;
            }
            $i = 0;
            while ($i < 11) {
                $j = 0;
                while ($j < 11) {
                    $l = $i % 2 | 0;
                    if (!(!$l && !($j % 2 | 0)) && !($l && ($j % 2 | 0))) {
                        var$25 = $this.$mix4Src;
                        var$24 = var$25.data;
                        var$23 = $this.$smallRender.data;
                        $biomeID = $i * 2 | 0;
                        $k = $biomeID * 25 | 0;
                        $randBiome = $j * 2 | 0;
                        $l = $randBiome + 2 | 0;
                        var$24[0] = var$23[$k + $l | 0];
                        $activeBiomeIndex = ($biomeID + 2 | 0) * 25 | 0;
                        var$24[1] = var$23[$activeBiomeIndex + $randBiome | 0];
                        var$24[2] = var$23[$activeBiomeIndex + ($randBiome + 4 | 0) | 0];
                        var$24[3] = var$23[(($biomeID + 4 | 0) * 25 | 0) + $l | 0];
                        var$18 = $plan.$small1.data;
                        $l = $activeBiomeIndex + $l | 0;
                        if (var$18[$l])
                            rw_ChunkGeneratorRealistic_mix4(var$25, var$23[$l], $this.$activeBiomeIds, $activeBiomeCount);
                    }
                    $j = $j + 1 | 0;
                }
                $i = $i + 1 | 0;
            }
            $i = 0;
            while ($i < 9) {
                $j = 0;
                while ($j < 9) {
                    var$18 = $this.$mix4Src;
                    var$24 = var$18.data;
                    var$25 = $this.$smallRender.data;
                    $activeBiomeIndex = $i * 2 | 0;
                    $k = ($activeBiomeIndex + 2 | 0) * 25 | 0;
                    $biomeID = $j * 2 | 0;
                    $randBiome = $biomeID + 2 | 0;
                    var$24[0] = var$25[$k + $randBiome | 0];
                    $worldX = ($activeBiomeIndex + 4 | 0) * 25 | 0;
                    var$24[1] = var$25[$worldX + $randBiome | 0];
                    $randBiome = $biomeID + 4 | 0;
                    var$24[2] = var$25[$k + $randBiome | 0];
                    var$24[3] = var$25[$worldX + $randBiome | 0];
                    var$23 = $plan.$small1.data;
                    $l = (($activeBiomeIndex + 3 | 0) * 25 | 0) + ($biomeID + 3 | 0) | 0;
                    if (var$23[$l])
                        rw_ChunkGeneratorRealistic_mix4(var$18, var$25[$l], $this.$activeBiomeIds, $activeBiomeCount);
                    $j = $j + 1 | 0;
                }
                $i = $i + 1 | 0;
            }
            $i = 0;
            while (true) {
                if ($i >= 16)
                    break a;
                $j = 0;
                while ($j < 16) {
                    $l = $i % 2 | 0;
                    if (!(!$l && !($j % 2 | 0)) && !($l && ($j % 2 | 0))) {
                        var$18 = $this.$mix4Src;
                        var$24 = var$18.data;
                        var$25 = $this.$smallRender.data;
                        $activeBiomeIndex = ($i + 3 | 0) * 25 | 0;
                        $k = $j + 4 | 0;
                        var$24[0] = var$25[$activeBiomeIndex + $k | 0];
                        $activeBiomeIndex = ($i + 4 | 0) * 25 | 0;
                        var$24[1] = var$25[$activeBiomeIndex + ($j + 3 | 0) | 0];
                        var$24[2] = var$25[$activeBiomeIndex + ($j + 5 | 0) | 0];
                        var$24[3] = var$25[(($i + 5 | 0) * 25 | 0) + $k | 0];
                        var$23 = $plan.$small1.data;
                        $l = $activeBiomeIndex + $k | 0;
                        if (var$23[$l])
                            rw_ChunkGeneratorRealistic_mix4(var$18, var$25[$l], $this.$activeBiomeIds, $activeBiomeCount);
                    }
                    $j = $j + 1 | 0;
                }
                $i = $i + 1 | 0;
            }
        }
    }
    $randBiome = 1;
    if ($b !== null)
        $randBiome = 0;
    d: {
        while ($offsetX < 16) {
            $j = $offsetZ;
            while ($j < 16) {
                $worldX = $x + $offsetX | 0;
                $worldZ = $y + $j | 0;
                if (Long_ne(rw_ChunkManagerRealistic_getVolcanoVicinityCoordinates($cmr, $worldX, $worldZ), (-9223372036854775808n)))
                    return 0;
                if (!$randBiome)
                    $underlyingBiome = $b;
                else {
                    $continent = 0.0;
                    $sampledBiome = $this.$perlin0;
                    var$31 = Math.fround(Math.fround($worldX) / 15.0);
                    $river = Math.fround(Math.fround($worldZ) / 15.0);
                    $river = Math.fround(0.5 + ru_PerlinNoise_noise2($sampledBiome, var$31, $river));
                    if ($river < 0.0)
                        $river = 0.0;
                    else if ($river > 0.9999899864196777)
                        $river = 0.9999899864196777;
                    $l = (($offsetX + 4 | 0) * 25 | 0) + ($j + 4 | 0) | 0;
                    $activeBiomeIndex = 0;
                    $underlyingBiome = $b;
                    while ($activeBiomeIndex < $activeBiomeCount) {
                        $k = $this.$activeBiomeIds.data[$activeBiomeIndex];
                        var$18 = $this.$smallRender.data;
                        if (var$18[$l].data[$k] > 0.0 && $continent <= 1.0) {
                            $continent = Math.fround($continent + var$18[$l].data[$k]);
                            if ($continent > $river) {
                                $underlyingBiome = rbr_RealisticBiomeBase_getBiome($k);
                                $continent = 2.0;
                            }
                        }
                        $activeBiomeIndex = $activeBiomeIndex + 1 | 0;
                    }
                }
                $dune = aw_MapBiomeSafety_canSkipSurface($underlyingBiome) ? 0 : 1;
                if ($dune) {
                    if ($mapHasLegacyVolcano)
                        break d;
                    if (!aw_MapBiomeSafety_canSampleDunes($underlyingBiome))
                        break d;
                }
                $base = $underlyingBiome.$baseBiome;
                if (!($underlyingBiome instanceof rbrl_RealisticBiomeMountainChain) && rw_ChunkManagerRealistic_getContinentValue($cmr, $worldX, $worldZ) >= 24.0) {
                    $river = Math.fround( -rw_ChunkManagerRealistic_getRiverStrength($cmr, $worldX, $worldZ, $this.$riverSample));
                    if ($river > 0.05000000074505806) {
                        $sampledBiome = $this.$perlin0;
                        var$35 = Math.fround(Math.fround($worldX) / 10.0);
                        $continent = Math.fround(Math.fround($worldZ) / 10.0);
                        if (Math.fround($river + Math.fround(ru_PerlinNoise_noise2($sampledBiome, var$35, $continent) * 0.15000000596046448)) > 0.800000011920929)
                            $base = $underlyingBiome.$riverBiome;
                    }
                }
                if ($dune)
                    $base = rw_ChunkGeneratorRealistic_mapDuneColumn($this, $cmr, $x, $y, $offsetX, $j, $activeBiomeCount, $underlyingBiome, $base);
                if (rs_Support_lavaCaveMarkerBiome !== null) {
                    $cave = rw_ChunkManagerRealistic_getLavaCaveCoordinates($cmr, $worldX, $worldZ);
                    if (Long_ne($cave, (-9223372036854775808n)) && rm_LavaCaveLandmark_isMarkerBiome($this.$perlin0, ru_ContinentalNoise_unpackVolcanoX($cave), ru_ContinentalNoise_unpackVolcanoY($cave)))
                        $base = rs_Support_lavaCaveMarkerBiome;
                }
                $result.data[($j * 16 | 0) + $offsetX | 0] = $base.$biomeID;
                $j = $j + $stride | 0;
            }
            $offsetX = $offsetX + $stride | 0;
        }
        return 1;
    }
    return 0;
},
rw_ChunkGeneratorRealistic_nearbyMountainChainInfluence = ($this, $localX, $localZ) => {
    let $maximum, $i, $distanceX, $distanceZ, $distanceSquared;
    $maximum = 0.0;
    $i = 0;
    while ($i < $this.$mapMountainCount) {
        $distanceX = Math.fround($this.$mapMountainXs.data[$i] - $localX | 0);
        $distanceZ = Math.fround($this.$mapMountainZs.data[$i] - $localZ | 0);
        $distanceSquared = Math.fround(Math.fround($distanceX * $distanceX) + Math.fround($distanceZ * $distanceZ));
        if (!($distanceSquared >= 2304.0))
            $maximum = jl_Math_max($maximum, Math.fround(1.0 - Math.fround(Math.fround(jl_Math_sqrt($distanceSquared)) / 48.0)));
        $i = $i + 1 | 0;
    }
    return $maximum;
},
rw_ChunkGeneratorRealistic_mapColumnNoise = ($this, $cmr, $x, $y, $i, $j, $activeBiomeCount) => {
    let $biomes, $continent, $ocean, $l, var$11, var$12, var$13, $river, $activeBiomeIndex, $uncarvedHeight, $k, $noiseBiome, $weight, $biomeHeight, $coordinates, $underlyingHeight, $volcanoHeight, $addedBlocks, $lavaBasin, $ashBlend, var$27, $ashNoise, $volcanicSurface, $caveCoordinates, $carvedHeight, $fade;
    $biomes = $this.$biomesForGeneration;
    if (!$this.$continental0) {
        $continent = Infinity;
        $this.$continentValues.data[($i * 16 | 0) + $j | 0] = Infinity;
        $ocean = rw_ChunkManagerRealistic_getTerrainOceanValue0($cmr, $x + $i | 0, $y + $j | 0);
    } else {
        $continent = rw_ChunkManagerRealistic_getContinentValue($cmr, $x + $i | 0, $y + $j | 0);
        $this.$continentValues.data[($i * 16 | 0) + $j | 0] = $continent;
        $ocean = rw_ChunkManagerRealistic_getTerrainOceanValue($cmr, $continent);
    }
    $l = (($i + 4 | 0) * 25 | 0) + ($j + 4 | 0) | 0;
    var$11 = $this.$testHeight.data;
    var$12 = ($i * 16 | 0) + $j | 0;
    var$11[var$12] = 0.0;
    $this.$mountainChainWeight.data[var$12] = 0.0;
    var$11 = $this.$volcanoSurfaceDepth.data;
    var$13 = ($j * 16 | 0) + $i | 0;
    var$11[var$13] = 0;
    $x = $x + $i | 0;
    $y = $y + $j | 0;
    $river = rw_ChunkManagerRealistic_getRiverStrength($cmr, $x, $y, $this.$riverSample);
    $this.$riverStrength.data[var$12] = $river;
    $activeBiomeIndex = 0;
    $uncarvedHeight = $river + 1.0;
    while ($activeBiomeIndex < $activeBiomeCount) {
        $k = $this.$activeBiomeIds.data[$activeBiomeIndex];
        if ($this.$smallRender.data[$l].data[$k] > 0.0) {
            $noiseBiome = rbr_RealisticBiomeBase_getBiome($k);
            $weight = $this.$smallRender.data[$l].data[$k];
            $biomeHeight = $noiseBiome.$rNoise0($this.$perlin0, $this.$cell0, $x, $y, $ocean, $weight, Math.fround($uncarvedHeight), $continent);
            var$11 = $this.$testHeight.data;
            var$11[var$12] = Math.fround(var$11[var$12] + Math.fround($biomeHeight * $weight));
            if ($noiseBiome instanceof rbrl_RealisticBiomeMountainChain) {
                var$11 = $this.$mountainChainWeight.data;
                var$11[var$12] = Math.fround(var$11[var$12] + $weight);
            }
        }
        $activeBiomeIndex = $activeBiomeIndex + 1 | 0;
    }
    $this.$mountainChainRiverHost.data[var$12] = jl_Math_max($this.$mountainChainWeight.data[var$12], rw_ChunkGeneratorRealistic_nearbyMountainChainInfluence($this, $i, $j));
    if (rs_Support_volcanoIsland instanceof rbro_RealisticBiomeIslandVolcano) {
        $coordinates = rw_ChunkManagerRealistic_getVolcanoVicinityCoordinates($cmr, $x, $y);
        if (Long_ne($coordinates, (-9223372036854775808n))) {
            a: {
                b: {
                    $underlyingHeight = $this.$testHeight.data[var$12];
                    $volcanoHeight = rbro_RealisticBiomeIslandVolcano_rNoiseAt(rs_Support_volcanoIsland, $this.$perlin0, ru_ContinentalNoise_unpackVolcanoX($coordinates), ru_ContinentalNoise_unpackVolcanoY($coordinates), rw_ChunkManagerRealistic_getVolcanoBaseHeight($cmr, $x, $y), $underlyingHeight);
                    $this.$testHeight.data[var$12] = $volcanoHeight;
                    $addedBlocks = ($volcanoHeight | 0) - ($underlyingHeight | 0) | 0;
                    $lavaBasin = rbro_RealisticBiomeIslandVolcano_isInsideLavaFill(rs_Support_volcanoIsland, $this.$perlin0, ru_ContinentalNoise_unpackVolcanoX($coordinates), ru_ContinentalNoise_unpackVolcanoY($coordinates));
                    $ashBlend = jl_Math_max(0.0, jl_Math_min0(1.0, Math.fround(Math.fround(Math.fround($addedBlocks) - 1.0) / 4.0)));
                    var$27 = $this.$perlin0;
                    $ocean = Math.fround(Math.fround($x) / 12.0);
                    $weight = Math.fround(Math.fround($y) / 12.0);
                    $ashNoise = jl_Math_max(0.0, jl_Math_min0(1.0, Math.fround(0.5 + Math.fround(ru_PerlinNoise_noise2(var$27, $ocean, $weight) * 0.5))));
                    if ($addedBlocks < 5) {
                        if ($addedBlocks <= 0)
                            break b;
                        if (!($ashBlend > $ashNoise))
                            break b;
                    }
                    $volcanicSurface = 1;
                    break a;
                }
                $volcanicSurface = 0;
            }
            if (!(!$volcanicSurface && !$lavaBasin) && Long_ne(rw_ChunkManagerRealistic_getVolcanoCoordinates($cmr, $x, $y), (-9223372036854775808n))) {
                $biomes.data[var$13] = rs_Support_volcanoIsland;
                var$11 = $this.$volcanoSurfaceDepth;
                var$11.data[var$13] = ($lavaBasin ? 6 : jl_Math_min(127, $addedBlocks)) << 24 >> 24;
            }
        }
    }
    if ($this.$continental0 && Long_eq(rw_ChunkManagerRealistic_getVolcanoVicinityCoordinates($cmr, $x, $y), (-9223372036854775808n))) {
        $caveCoordinates = rw_ChunkManagerRealistic_getLavaCaveCoordinates($cmr, $x, $y);
        if (Long_ne($caveCoordinates, (-9223372036854775808n)))
            $this.$testHeight.data[var$12] = rm_LavaCaveLandmark_surfaceHeight($this.$perlin0, ru_ContinentalNoise_unpackVolcanoX($caveCoordinates), ru_ContinentalNoise_unpackVolcanoY($caveCoordinates), $this.$testHeight.data[var$12]);
    }
    $uncarvedHeight = $this.$testHeight.data[var$12];
    $carvedHeight = rw_ChunkManagerRealistic_calculateRiver($cmr, $x, $y, $river, $uncarvedHeight, $this.$riverSample);
    $this.$riverBedHeight.data[var$12] = $carvedHeight;
    $fade = jl_Math_max(0.0, jl_Math_min0(1.0, Math.fround(Math.fround($this.$mountainChainWeight.data[var$12] - 0.3499999940395355) / 0.6499999761581421)));
    $weight = Math.fround(Math.fround($fade * $fade) * Math.fround(3.0 - Math.fround(2.0 * $fade)));
    $this.$testHeight.data[var$12] = Math.fround($carvedHeight + Math.fround(Math.fround($uncarvedHeight - $carvedHeight) * $weight));
},
rw_ChunkGeneratorRealistic_carveMapColumn = ($this, $chunkX, $chunkZ, $localX, $localZ) => {
    let $blocks, $metadata, $terrainIndex, $mountainWeight, $worldX, $worldZ, $tunnel, $junction, $surface, $mountainHost, $tunnelStrength, $tunnelCurve, $tunnelFloor, $tunnelCeiling, $overheadHost, $chamberStrength, $chamberCurve, $blockY, $openingBottom;
    $blocks = $this.$chunkBlocks;
    $metadata = $this.$chunkMetadata;
    $terrainIndex = ($localX * 16 | 0) + $localZ | 0;
    $mountainWeight = $this.$mountainChainRiverHost.data[$terrainIndex];
    if ($mountainWeight <= 0.10000000149011612)
        return;
    $worldX = ($chunkX * 16 | 0) + $localX | 0;
    $worldZ = ($chunkZ * 16 | 0) + $localZ | 0;
    $tunnel = rw_ChunkManagerRealistic_getRiverTunnelStrength($this.$cmr, $worldX, $worldZ);
    $junction = rw_ChunkManagerRealistic_getRiverJunctionStrength($this.$cmr, $worldX, $worldZ);
    if ($tunnel <= 0.0 && $junction <= 0.0)
        return;
    $surface = jl_Math_min(255, $this.$testHeight.data[$terrainIndex] | 0);
    $mountainHost = rw_ChunkGeneratorRealistic_smoothstep(Math.fround(Math.fround($mountainWeight - 0.10000000149011612) / 0.4000000059604645));
    $tunnelStrength = Math.fround($tunnel * $mountainHost);
    $tunnelCurve = Math.fround(jl_Math_sqrt(jl_Math_max(0.0, Math.fround($tunnelStrength * Math.fround(2.0 - $tunnelStrength)))));
    $tunnelFloor = jl_Math_min(jl_Math_min(62, (jl_Math_floor($this.$riverBedHeight.data[$terrainIndex]) | 0) + 1 | 0), 62 - jl_Math_round(Math.fround($tunnelCurve * 4.0)) | 0);
    $tunnelCeiling = 62 + jl_Math_round(Math.fround($tunnelCurve * 11.0)) | 0;
    $overheadHost = rw_ChunkGeneratorRealistic_smoothstep(Math.fround(Math.fround(Math.fround($surface) - 76.0) / 24.0));
    $chamberStrength = Math.fround(Math.fround($junction * $mountainHost) * $overheadHost);
    if ($chamberStrength > 0.0) {
        $chamberCurve = Math.fround(jl_Math_sqrt($chamberStrength));
        $tunnelFloor = jl_Math_min($tunnelFloor, 63 - jl_Math_round(Math.fround($chamberCurve * 23.0)) | 0);
        $tunnelCeiling = jl_Math_max0(jl_Math_min(jl_Math_max0($tunnelCeiling, 63 + jl_Math_round(Math.fround($chamberCurve * 42.0)) | 0), $surface - 10 | 0), $tunnelCeiling);
    }
    $blockY = jl_Math_max0(1, $tunnelFloor);
    while ($blockY <= jl_Math_min(255, $tunnelCeiling)) {
        rw_ChunkGeneratorRealistic_setRiverCaveBlock($blocks, $metadata, $localX, $localZ, $blockY);
        $blockY = $blockY + 1 | 0;
    }
    a: {
        if ($chamberStrength > 0.699999988079071 && $surface > $tunnelCeiling) {
            $openingBottom = jl_Math_max0($tunnelCeiling + 1 | 0, 63);
            $chunkZ = $surface - $openingBottom | 0;
            $blockY = $openingBottom;
            while (true) {
                if ($blockY > $surface)
                    break a;
                if ($chamberStrength >= Math.fround(0.699999988079071 + Math.fround(Math.fround(Math.fround($blockY - $openingBottom | 0) / Math.fround(jl_Math_max0(1, $chunkZ))) * 0.15000000596046448)))
                    rw_ChunkGeneratorRealistic_setRiverCaveBlock($blocks, $metadata, $localX, $localZ, $blockY);
                $blockY = $blockY + 1 | 0;
            }
        }
    }
},
rw_ChunkGeneratorRealistic_mapDuneColumn = ($this, $cmr, $x, $z, $lx, $lz, $activeCount, $selected, $base) => {
    let var$9, $column, $height, $y, var$13, var$14;
    rw_ChunkGeneratorRealistic_mapColumnNoise($this, $cmr, $x, $z, $lx, $lz, $activeCount);
    var$9 = ($lx * 16 | 0) + $lz | 0;
    $column = var$9 * 256 | 0;
    $height = $this.$testHeight.data[var$9] | 0;
    $y = 0;
    while ($y < 256) {
        var$13 = $this.$chunkBlocks;
        var$14 = $column + $y | 0;
        if ($y <= $height) {
            nmi_Blocks_$callClinit();
            $cmr = nmi_Blocks_stone;
        } else if ($y >= 63) {
            nmi_Blocks_$callClinit();
            $cmr = nmi_Blocks_air;
        } else {
            nmi_Blocks_$callClinit();
            $cmr = nmi_Blocks_water;
        }
        var$13.data[var$14] = $cmr;
        $this.$chunkMetadata.data[var$14] = 0;
        $y = $y + 1 | 0;
    }
    rw_ChunkGeneratorRealistic_carveMapColumn($this, jl_Math_floorDiv($x, 16), jl_Math_floorDiv($z, 16), $lx, $lz);
    var$13 = $this.$baseBiomesList.data;
    $activeCount = ($lz * 16 | 0) + $lx | 0;
    var$13[$activeCount] = $base;
    $selected.$rReplace($this.$chunkBlocks, $this.$chunkMetadata, $x + $lx | 0, $z + $lz | 0, $lz, $lx, (-1), $this.$worldObj, $this.$rand0, $this.$perlin0, $this.$cell0, $this.$testHeight, Math.fround( -$this.$riverStrength.data[var$9]), $this.$baseBiomesList);
    return $this.$baseBiomesList.data[$activeCount];
};
function nmwg_MapGenBase() {
    let a = this; jl_Object.call(a);
    a.$range = 0;
    a.$rand = null;
    a.$worldObj0 = null;
}
let nmwg_MapGenBase_generate = (var$0, var$1, var$2, var$3, var$4, var$5) => {
    let var$6, var$7, var$8, var$9, var$10, var$11, var$12, var$13, var$14, var$15;
    var$6 = var$0.$range;
    var$0.$worldObj0 = var$2;
    var$1 = var$0.$rand;
    var$7 = var$2.$seed1;
    var$1.$seed0 = var$7;
    var$7 = aw_JavaRandom_nextLong(var$1);
    var$8 = aw_JavaRandom_nextLong(var$0.$rand);
    var$9 = var$3 - var$6 | 0;
    var$10 = var$3 + var$6 | 0;
    var$11 = var$4 - var$6 | 0;
    var$12 = var$4 + var$6 | 0;
    while (var$9 <= var$10) {
        var$13 = var$11;
        while (var$13 <= var$12) {
            var$14 = Long_mul(Long_fromInt(var$9), var$7);
            var$15 = Long_mul(Long_fromInt(var$13), var$8);
            var$1 = var$0.$rand;
            var$14 = Long_xor(Long_xor(var$14, var$15), var$2.$seed1);
            var$1.$seed0 = var$14;
            nmwg_MapGenCaves_func_151538_a(var$0, var$2, var$9, var$13, var$3, var$4, var$5);
            var$13 = var$13 + 1 | 0;
        }
        var$9 = var$9 + 1 | 0;
    }
};
function nmwg_MapGenCaves() {
    nmwg_MapGenBase.call(this);
    this.$angelica$fastrand = null;
}
let nmwg_MapGenCaves_func_151541_a = ($this, $p_151541_1_, $p_151541_3_, $p_151541_4_, $p_151541_5_, $p_151541_6_, $p_151541_8_, $p_151541_10_, $p_151541_12_, $p_151541_13_, $p_151541_14_, $p_151541_15_, $p_151541_16_, $p_151541_17_) => {
    let var$14, $d4, var$16, $d5, $f3, $f4, var$20, $j1, $flag2, $k1, $flag, var$25, var$26, var$27, var$28, var$29, var$30, $d6, $d7, $f5, $f6, var$35, $d8, $d9, $d10, $d11, $i4, $l1, $j4, $i2, $k4, $j2, $flag3, $k2, $l2, $i3, $j3, $d13, $d14, $k3, $flag1, $l3, $d12;
    var$14 = $p_151541_3_ * 16 | 0;
    $d4 = var$14 + 8 | 0;
    var$16 = $p_151541_4_ * 16 | 0;
    $d5 = var$16 + 8 | 0;
    $f3 = 0.0;
    $f4 = 0.0;
    var$20 = nmwg_MapGenCaves_wrapOperation$cjj000$hodgepodge$angelica$fastrand($this, $p_151541_1_, null);
    if ($p_151541_16_ <= 0) {
        $j1 = ($this.$range * 16 | 0) - 16 | 0;
        $p_151541_16_ = $j1 - aw_JavaRandom_nextInt(var$20, $j1 / 4 | 0) | 0;
    }
    $flag2 = 0;
    if ($p_151541_15_ == (-1)) {
        $p_151541_15_ = $p_151541_16_ / 2 | 0;
        $flag2 = 1;
    }
    $k1 = aw_JavaRandom_nextInt(var$20, $p_151541_16_ / 2 | 0) + ($p_151541_16_ / 4 | 0) | 0;
    $flag = aw_JavaRandom_nextInt(var$20, 6) ? 0 : 1;
    var$25 = $rt_compare_less($p_151541_12_, 1.0);
    var$26 = $p_151541_12_ + 2.0;
    var$27 = $d4 - 16.0;
    var$28 = $d5 - 16.0;
    var$29 = $d4 + 16.0;
    var$30 = $d5 + 16.0;
    a: {
        while (true) {
            if ($p_151541_15_ >= $p_151541_16_)
                break a;
            $d6 = 1.5 + Math.fround(Math.fround(aw_CaveMath_sin(Math.fround(Math.fround(Math.fround($p_151541_15_) * 3.1415927410125732) / Math.fround($p_151541_16_))) * $p_151541_12_) * 1.0);
            $d7 = $d6 * $p_151541_17_;
            $f5 = aw_CaveMath_cos($p_151541_14_);
            $f6 = aw_CaveMath_sin($p_151541_14_);
            $p_151541_6_ = $p_151541_6_ + Math.fround(aw_CaveMath_cos($p_151541_13_) * $f5);
            $p_151541_8_ = $p_151541_8_ + $f6;
            $p_151541_10_ = $p_151541_10_ + Math.fround(aw_CaveMath_sin($p_151541_13_) * $f5);
            var$35 = !$flag ? Math.fround($p_151541_14_ * 0.699999988079071) : Math.fround($p_151541_14_ * 0.9200000166893005);
            $p_151541_14_ = Math.fround(var$35 + Math.fround($f4 * 0.10000000149011612));
            $p_151541_13_ = Math.fround($p_151541_13_ + Math.fround($f3 * 0.10000000149011612));
            $f6 = Math.fround($f4 * 0.8999999761581421);
            var$35 = Math.fround($f3 * 0.75);
            $f4 = Math.fround($f6 + Math.fround(Math.fround(Math.fround(aw_JavaRandom_nextFloat(var$20) - aw_JavaRandom_nextFloat(var$20)) * aw_JavaRandom_nextFloat(var$20)) * 2.0));
            $f3 = Math.fround(var$35 + Math.fround(Math.fround(Math.fround(aw_JavaRandom_nextFloat(var$20) - aw_JavaRandom_nextFloat(var$20)) * aw_JavaRandom_nextFloat(var$20)) * 4.0));
            if (!$flag2 && $p_151541_15_ == $k1 && var$25 > 0 && $p_151541_16_ > 0) {
                $p_151541_1_ = aw_JavaRandom_nextLong(var$20);
                $p_151541_12_ = Math.fround(Math.fround(aw_JavaRandom_nextFloat(var$20) * 0.5) + 0.5);
                var$35 = Math.fround($p_151541_13_ - 1.5707963705062866);
                $f5 = $p_151541_14_ / 3.0;
                nmwg_MapGenCaves_func_151541_a($this, $p_151541_1_, $p_151541_3_, $p_151541_4_, $p_151541_5_, $p_151541_6_, $p_151541_8_, $p_151541_10_, $p_151541_12_, var$35, Math.fround($f5), $p_151541_15_, $p_151541_16_, 1.0);
                nmwg_MapGenCaves_func_151541_a($this, aw_JavaRandom_nextLong(var$20), $p_151541_3_, $p_151541_4_, $p_151541_5_, $p_151541_6_, $p_151541_8_, $p_151541_10_, Math.fround(Math.fround(aw_JavaRandom_nextFloat(var$20) * 0.5) + 0.5), Math.fround($p_151541_13_ + 1.5707963705062866), Math.fround($f5), $p_151541_15_, $p_151541_16_, 1.0);
                return;
            }
            if (!(!$flag2 && !aw_JavaRandom_nextInt(var$20, 4))) {
                $d8 = $p_151541_6_ - $d4;
                $d9 = $p_151541_10_ - $d5;
                $d10 = $p_151541_16_ - $p_151541_15_ | 0;
                $d11 = Math.fround(Math.fround(var$26) + 16.0);
                if ($d8 * $d8 + $d9 * $d9 - $d10 * $d10 > $d11 * $d11)
                    break;
                if (!aw_DungeonReach_recordIfActive($p_151541_6_, $p_151541_8_, $p_151541_10_, $d6, $d7)) {
                    $d8 = $d6 * 2.0;
                    if ($p_151541_6_ >= var$27 - $d8 && $p_151541_10_ >= var$28 - $d8 && $p_151541_6_ <= var$29 + $d8 && $p_151541_10_ <= var$30 + $d8) {
                        $i4 = (aw_CaveMath_floor_double($p_151541_6_ - $d6) - var$14 | 0) - 1 | 0;
                        $l1 = (aw_CaveMath_floor_double($p_151541_6_ + $d6) - var$14 | 0) + 1 | 0;
                        $j4 = aw_CaveMath_floor_double($p_151541_8_ - $d7) - 1 | 0;
                        $i2 = aw_CaveMath_floor_double($p_151541_8_ + $d7) + 1 | 0;
                        $k4 = (aw_CaveMath_floor_double($p_151541_10_ - $d6) - var$16 | 0) - 1 | 0;
                        $j2 = (aw_CaveMath_floor_double($p_151541_10_ + $d6) - var$16 | 0) + 1 | 0;
                        if ($i4 < 0)
                            $i4 = 0;
                        if ($l1 > 16)
                            $l1 = 16;
                        if ($j4 < 1)
                            $j4 = 1;
                        if ($i2 > 248)
                            $i2 = 248;
                        if ($k4 < 0)
                            $k4 = 0;
                        if ($j2 > 16)
                            $j2 = 16;
                        $flag3 = 0;
                        $k2 = $i4;
                        while (!$flag3 && $k2 < $l1) {
                            $l2 = $k4;
                            while (!$flag3 && $l2 < $j2) {
                                $i3 = $i2 + 1 | 0;
                                while (!$flag3) {
                                    $j1 = $rt_compare($i3, $j4 - 1 | 0);
                                    if ($j1 < 0)
                                        break;
                                    $j3 = ((($k2 * 16 | 0) + $l2 | 0) * 256 | 0) + $i3 | 0;
                                    if ($i3 >= 0 && $i3 < 256) {
                                        if (nmwg_MapGenCaves_isOceanBlock($this, $p_151541_5_, $j3, $k2, $i3, $l2, $p_151541_3_, $p_151541_4_))
                                            $flag3 = 1;
                                        if ($j1 && $k2 != $i4 && $k2 != ($l1 - 1 | 0) && $l2 != $k4 && $l2 != ($j2 - 1 | 0))
                                            $i3 = $j4;
                                    }
                                    $i3 = $i3 + (-1) | 0;
                                }
                                $l2 = $l2 + 1 | 0;
                            }
                            $k2 = $k2 + 1 | 0;
                        }
                        if (!$flag3) {
                            while ($i4 < $l1) {
                                $d13 = (($i4 + var$14 | 0) + 0.5 - $p_151541_6_) / $d6;
                                $d11 = $d13 * $d13;
                                $j3 = $k4;
                                while ($j3 < $j2) {
                                    b: {
                                        $d14 = (($j3 + var$16 | 0) + 0.5 - $p_151541_10_) / $d6;
                                        $k3 = ((($i4 * 16 | 0) + $j3 | 0) * 256 | 0) + $i2 | 0;
                                        $flag1 = 0;
                                        $d8 = $d14 * $d14;
                                        if ($d11 + $d8 < 1.0) {
                                            $l3 = $i2 - 1 | 0;
                                            while (true) {
                                                if ($l3 < $j4)
                                                    break b;
                                                $d12 = ($l3 + 0.5 - $p_151541_8_) / $d7;
                                                if ($d12 > (-0.7) && $d11 + $d12 * $d12 + $d8 < 1.0) {
                                                    if (nmwg_MapGenCaves_isTopBlock($this, $p_151541_5_, $k3, $i4, $l3, $j3, $p_151541_3_, $p_151541_4_))
                                                        $flag1 = 1;
                                                    nmwg_MapGenCaves_digBlock($this, $p_151541_5_, $k3, $i4, $l3, $j3, $p_151541_3_, $p_151541_4_, $flag1);
                                                }
                                                $k3 = $k3 + (-1) | 0;
                                                $l3 = $l3 + (-1) | 0;
                                            }
                                        }
                                    }
                                    $j3 = $j3 + 1 | 0;
                                }
                                $i4 = $i4 + 1 | 0;
                            }
                            if ($flag2)
                                break a;
                        }
                    }
                }
            }
            $p_151541_15_ = $p_151541_15_ + 1 | 0;
        }
        return;
    }
},
nmwg_MapGenCaves_isExceptionBiome = ($this, $biome) => {
    nmwb_BiomeGenBase_$callClinit();
    if ($biome === nmwb_BiomeGenBase_mushroomIsland)
        return 1;
    if ($biome === nmwb_BiomeGenBase_beach)
        return 1;
    if ($biome !== nmwb_BiomeGenBase_desert)
        return 0;
    return 1;
},
nmwg_MapGenCaves_isOceanBlock = ($this, $data, $index, $x, $y, $z, $chunkX, $chunkZ) => {
    let var$8;
    $data = $data.data;
    var$8 = $data[$index];
    nmi_Blocks_$callClinit();
    return var$8 !== nmi_Blocks_flowing_water && $data[$index] !== nmi_Blocks_water ? 0 : 1;
},
nmwg_MapGenCaves_func_151538_a = ($this, $p_151538_1_, $p_151538_2_, $p_151538_3_, $p_151538_4_, $p_151538_5_, $p_151538_6_) => {
    let $i1, $j1, var$9, var$10, $d0, $d1, $d2, $k1, $l1, $f, $f1, $f2;
    $p_151538_1_ = $this.$rand;
    $i1 = aw_JavaRandom_nextInt($p_151538_1_, aw_JavaRandom_nextInt($p_151538_1_, aw_JavaRandom_nextInt($p_151538_1_, 15) + 1 | 0) + 1 | 0);
    if (aw_JavaRandom_nextInt($this.$rand, 7))
        $i1 = 0;
    $j1 = 0;
    var$9 = $p_151538_2_ * 16 | 0;
    var$10 = $p_151538_3_ * 16 | 0;
    while ($j1 < $i1) {
        $d0 = var$9 + aw_JavaRandom_nextInt($this.$rand, 16) | 0;
        $p_151538_1_ = $this.$rand;
        $d1 = aw_JavaRandom_nextInt($p_151538_1_, aw_JavaRandom_nextInt($p_151538_1_, 120) + 8 | 0);
        $d2 = var$10 + aw_JavaRandom_nextInt($this.$rand, 16) | 0;
        $k1 = 1;
        if (!aw_JavaRandom_nextInt($this.$rand, 4)) {
            nmwg_MapGenCaves_func_151541_a($this, aw_JavaRandom_nextLong($this.$rand), $p_151538_4_, $p_151538_5_, $p_151538_6_, $d0, $d1, $d2, Math.fround(1.0 + Math.fround(aw_JavaRandom_nextFloat($this.$rand) * 6.0)), 0.0, 0.0, (-1), (-1), 0.5);
            $k1 = $k1 + aw_JavaRandom_nextInt($this.$rand, 4) | 0;
        }
        $l1 = 0;
        while ($l1 < $k1) {
            $f = Math.fround(Math.fround(aw_JavaRandom_nextFloat($this.$rand) * 3.1415927410125732) * 2.0);
            $f1 = Math.fround(Math.fround(Math.fround(aw_JavaRandom_nextFloat($this.$rand) - 0.5) * 2.0) / 8.0);
            $f2 = Math.fround(Math.fround(aw_JavaRandom_nextFloat($this.$rand) * 2.0) + aw_JavaRandom_nextFloat($this.$rand));
            if (!aw_JavaRandom_nextInt($this.$rand, 10))
                $f2 = Math.fround($f2 * Math.fround(Math.fround(Math.fround(aw_JavaRandom_nextFloat($this.$rand) * aw_JavaRandom_nextFloat($this.$rand)) * 3.0) + 1.0));
            nmwg_MapGenCaves_func_151541_a($this, aw_JavaRandom_nextLong($this.$rand), $p_151538_4_, $p_151538_5_, $p_151538_6_, $d0, $d1, $d2, $f2, $f, $f1, 0, 0, 1.0);
            $l1 = $l1 + 1 | 0;
        }
        $j1 = $j1 + 1 | 0;
    }
},
nmwg_MapGenCaves_digBlock = ($this, $data, $index, $x, $y, $z, $chunkX, $chunkZ, $foundTop) => {
    let $biome, $top, $filler, $block;
    $biome = nmw_World_getBiomeGenForCoords($this.$worldObj0, $x + ($chunkX * 16 | 0) | 0, $z + ($chunkZ * 16 | 0) | 0);
    if (!nmwg_MapGenCaves_isExceptionBiome($this, $biome))
        $top = $biome.$topBlock;
    else {
        nmi_Blocks_$callClinit();
        $top = nmi_Blocks_grass;
    }
    if (!nmwg_MapGenCaves_isExceptionBiome($this, $biome))
        $filler = $biome.$fillerBlock;
    else {
        nmi_Blocks_$callClinit();
        $filler = nmi_Blocks_dirt;
    }
    $data = $data.data;
    $block = $data[$index];
    nmi_Blocks_$callClinit();
    if (!($block !== nmi_Blocks_stone && $block !== $filler && $block !== $top)) {
        if ($y < 10)
            $data[$index] = nmi_Blocks_lava;
        else {
            $data[$index] = null;
            if ($foundTop) {
                $index = $index - 1 | 0;
                if ($data[$index] === $filler)
                    $data[$index] = $top;
            }
        }
    }
},
nmwg_MapGenCaves_isTopBlock = ($this, $data, $index, $x, $y, $z, $chunkX, $chunkZ) => {
    let $biome;
    $biome = nmw_World_getBiomeGenForCoords($this.$worldObj0, $x + ($chunkX * 16 | 0) | 0, $z + ($chunkZ * 16 | 0) | 0);
    if (!nmwg_MapGenCaves_isExceptionBiome($this, $biome))
        $index = $data.data[$index] !== $biome.$topBlock ? 0 : 1;
    else {
        $biome = $data.data[$index];
        nmi_Blocks_$callClinit();
        $index = $biome !== nmi_Blocks_grass ? 0 : 1;
    }
    return $index;
},
nmwg_MapGenCaves_wrapOperation$cjj000$hodgepodge$angelica$fastrand = ($this, $seed, $original) => {
    $original = $this.$angelica$fastrand;
    $original.$seed0 = $seed;
    return $original;
},
rbb_BaseBiomes = $rt_classWithoutFields(),
rbb_BaseBiomes_load = () => {
    ra_RWGBiomes_baseRiverIce = nmwb_BiomeGenBase__init_(300, $rt_s(103));
    ra_RWGBiomes_baseRiverCold = nmwb_BiomeGenBase__init_(301, $rt_s(104));
    ra_RWGBiomes_baseRiverTemperate = nmwb_BiomeGenBase__init_(302, $rt_s(105));
    ra_RWGBiomes_baseRiverHot = nmwb_BiomeGenBase__init_(303, $rt_s(106));
    ra_RWGBiomes_baseRiverWet = nmwb_BiomeGenBase__init_(304, $rt_s(107));
    ra_RWGBiomes_baseRiverOasis = nmwb_BiomeGenBase__init_(305, $rt_s(108));
    ra_RWGBiomes_baseOceanIce = nmwb_BiomeGenBase__init_(306, $rt_s(109));
    ra_RWGBiomes_baseOceanCold = nmwb_BiomeGenBase__init_(307, $rt_s(110));
    ra_RWGBiomes_baseOceanTemperate = nmwb_BiomeGenBase__init_(308, $rt_s(111));
    ra_RWGBiomes_baseOceanHot = nmwb_BiomeGenBase__init_(309, $rt_s(112));
    ra_RWGBiomes_baseOceanWet = nmwb_BiomeGenBase__init_(310, $rt_s(113));
    ra_RWGBiomes_baseOceanOasis = nmwb_BiomeGenBase__init_(311, $rt_s(114));
    ra_RWGBiomes_baseSnowDesert = nmwb_BiomeGenBase__init_(312, $rt_s(115));
    ra_RWGBiomes_baseSnowForest = nmwb_BiomeGenBase__init_(313, $rt_s(116));
    ra_RWGBiomes_baseColdPlains = nmwb_BiomeGenBase__init_(314, $rt_s(117));
    ra_RWGBiomes_baseColdForest = nmwb_BiomeGenBase__init_(315, $rt_s(118));
    ra_RWGBiomes_baseHotPlains = nmwb_BiomeGenBase__init_(316, $rt_s(119));
    ra_RWGBiomes_baseHotForest = nmwb_BiomeGenBase__init_(317, $rt_s(120));
    ra_RWGBiomes_baseHotDesert = nmwb_BiomeGenBase__init_(318, $rt_s(121));
    ra_RWGBiomes_basePlains = nmwb_BiomeGenBase__init_(319, $rt_s(122));
    ra_RWGBiomes_baseTropicalIsland = nmwb_BiomeGenBase__init_(320, $rt_s(123));
    ra_RWGBiomes_baseRedwood = nmwb_BiomeGenBase__init_(321, $rt_s(124));
    ra_RWGBiomes_baseJungle = nmwb_BiomeGenBase__init_(322, $rt_s(125));
    ra_RWGBiomes_baseOasis = nmwb_BiomeGenBase__init_(323, $rt_s(126));
    ra_RWGBiomes_baseTemperateForest = nmwb_BiomeGenBase__init_(324, $rt_s(127));
    ra_RWGBiomes_baseJungleMesa = nmwb_BiomeGenBase__init_(325, $rt_s(128));
    ra_RWGBiomes_baseHighRainforest = nmwb_BiomeGenBase__init_(326, $rt_s(129));
    ra_RWGBiomes_baseJungleHills = nmwb_BiomeGenBase__init_(327, $rt_s(130));
    ra_RWGBiomes_baseJungleCanyon = nmwb_BiomeGenBase__init_(328, $rt_s(131));
    ra_RWGBiomes_baseRedwoodJungle = nmwb_BiomeGenBase__init_(329, $rt_s(132));
},
jl_AutoCloseable = $rt_classWithoutFields(0),
ji_Closeable = $rt_classWithoutFields(0),
ji_Flushable = $rt_classWithoutFields(0),
ji_OutputStream = $rt_classWithoutFields();
function ji_FilterOutputStream() {
    ji_OutputStream.call(this);
    this.$out0 = null;
}
function ji_PrintStream() {
    let a = this; ji_FilterOutputStream.call(a);
    a.$autoFlush = 0;
    a.$sb = null;
    a.$buffer0 = null;
    a.$charset = null;
}
let otcic_JsConsolePrintStream = $rt_classWithoutFields(ji_PrintStream),
otcic_JsConsolePrintStream_println = ($this, $s) => {
    let var$2;
    var$2 = $this;
    otcic_JSStdoutPrintStream_print(var$2, $s);
    otcic_JSStdoutPrintStream_print(var$2, $rt_s(133));
},
otcic_JsConsolePrintStream_println1 = $this => {
    otcic_JSStdoutPrintStream_print($this, $rt_s(133));
},
otcic_JsConsolePrintStream_println0 = ($this, $s) => {
    let var$2, var$3, var$4, var$5;
    var$2 = $rt_s(2);
    if ($s !== null) {
        $s = $s;
        var$2 = jl_StringBuilder__init_();
        jl_StringBuilder_append2(var$2, 91);
        var$3 = $s.$map3;
        if (var$3.$cachedKeySet === null) {
            var$4 = new ju_AbstractMap$KeySet;
            var$4.$this$0 = var$3;
            jl_Object__init_(var$4);
            var$3.$cachedKeySet = var$4;
        }
        var$3 = var$3.$cachedKeySet.$iterator();
        if (var$3.$hasNext()) {
            var$4 = var$3.$next();
            if (var$4 === $s)
                var$4 = $rt_s(134);
            jl_StringBuilder_append1(var$2, var$4);
        }
        while (var$3.$hasNext()) {
            var$4 = var$3.$next();
            var$5 = jl_StringBuilder_append(var$2, $rt_s(75));
            if (var$4 === $s)
                var$4 = $rt_s(134);
            jl_StringBuilder_append1(var$5, var$4);
        }
        jl_StringBuilder_append2(var$2, 93);
        var$2 = jl_AbstractStringBuilder_toString(var$2);
    }
    otcic_JsConsolePrintStream_println($this, var$2);
},
otcic_JSStdoutPrintStream = $rt_classWithoutFields(otcic_JsConsolePrintStream),
otcic_JSStdoutPrintStream_print = ($this, $s) => {
    if ($s === null)
        $s = $rt_s(2);
    $rt_putStdout($rt_ustr($s));
},
ju_SortedMap = $rt_classWithoutFields(0),
ju_NavigableMap = $rt_classWithoutFields(0);
function ju_TreeMap() {
    let a = this; ju_AbstractMap.call(a);
    a.$root = null;
    a.$comparator = null;
    a.$originalComparator = null;
    a.$modCount2 = 0;
    a.$cachedEntrySet = null;
}
let ju_TreeMap_pathToExactOrNext = ($this, $key, $reverse) => {
    let $path, var$4, $depth, $node, var$7, var$8, $cmp;
    $path = $rt_createArray(ju_TreeMap$TreeNode, ju_TreeMap_height($this));
    var$4 = $path.data;
    $depth = 0;
    $node = $this.$root;
    a: {
        while ($node !== null) {
            var$7 = $this.$comparator;
            var$8 = $node.$key;
            $cmp = ju_Comparator$NaturalOrder_compare(var$7, $key, var$8);
            if ($reverse)
                $cmp =  -$cmp | 0;
            if (!$cmp) {
                $reverse = $depth + 1 | 0;
                var$4[$depth] = $node;
                break a;
            }
            if ($cmp >= 0)
                $node = ju_TreeMap$TreeNode_down($node, $reverse);
            else {
                $cmp = $depth + 1 | 0;
                var$4[$depth] = $node;
                $node = ju_TreeMap$TreeNode_forward($node, $reverse);
                $depth = $cmp;
            }
        }
        $reverse = $depth;
    }
    return ju_Arrays_copyOf($path, $reverse);
},
ju_TreeMap_pathToNext = ($this, $key, $reverse) => {
    let $path, var$4, $depth, $node, var$7, var$8, $cmp;
    $path = $rt_createArray(ju_TreeMap$TreeNode, ju_TreeMap_height($this));
    var$4 = $path.data;
    $depth = 0;
    $node = $this.$root;
    while ($node !== null) {
        var$7 = $this.$comparator;
        var$8 = $node.$key;
        $cmp = ju_Comparator$NaturalOrder_compare(var$7, $key, var$8);
        if ($reverse)
            $cmp =  -$cmp | 0;
        if ($cmp >= 0)
            $node = ju_TreeMap$TreeNode_down($node, $reverse);
        else {
            $cmp = $depth + 1 | 0;
            var$4[$depth] = $node;
            $node = ju_TreeMap$TreeNode_forward($node, $reverse);
            $depth = $cmp;
        }
    }
    return ju_Arrays_copyOf($path, $depth);
},
ju_TreeMap_pathToFirst = ($this, $reverse) => {
    let $path, var$3, $depth, $node, var$6;
    $path = $rt_createArray(ju_TreeMap$TreeNode, ju_TreeMap_height($this));
    var$3 = $path.data;
    $depth = 0;
    $node = $this.$root;
    while ($node !== null) {
        var$6 = $depth + 1 | 0;
        var$3[$depth] = $node;
        $node = ju_TreeMap$TreeNode_forward($node, $reverse);
        $depth = var$6;
    }
    return ju_Arrays_copyOf($path, $depth);
},
ju_TreeMap_getOrCreateNode = ($this, $root, $key) => {
    let var$3, var$4, $cmp, var$6;
    if ($root === null) {
        $root = new ju_TreeMap$TreeNode;
        var$3 = null;
        $root.$key = $key;
        $root.$value3 = var$3;
        $root.$height0 = 1;
        $root.$size1 = 1;
        return $root;
    }
    var$3 = $this.$comparator;
    var$4 = $root.$key;
    $cmp = ju_Comparator$NaturalOrder_compare(var$3, $key, var$4);
    if (!$cmp)
        return $root;
    if ($cmp >= 0)
        $root.$right = ju_TreeMap_getOrCreateNode($this, $root.$right, $key);
    else
        $root.$left = ju_TreeMap_getOrCreateNode($this, $root.$left, $key);
    ju_TreeMap$TreeNode_fix($root);
    var$6 = ju_TreeMap$TreeNode_factor($root);
    if (var$6 == 2) {
        if (ju_TreeMap$TreeNode_factor($root.$right) < 0)
            $root.$right = ju_TreeMap$TreeNode_rotateRight($root.$right);
        $root = ju_TreeMap$TreeNode_rotateLeft($root);
    } else if (var$6 == (-2)) {
        if (ju_TreeMap$TreeNode_factor($root.$left) > 0)
            $root.$left = ju_TreeMap$TreeNode_rotateLeft($root.$left);
        $root = ju_TreeMap$TreeNode_rotateRight($root);
    }
    return $root;
},
ju_TreeMap_height = $this => {
    let var$1;
    var$1 = $this.$root;
    return var$1 === null ? 0 : var$1.$height0;
},
ju_Objects = $rt_classWithoutFields(),
ju_Objects_equals = ($a, $b) => {
    if ($a === $b)
        return 1;
    return $a !== null ? $a.$equals($b) : $b !== null ? 0 : 1;
},
ju_Objects_requireNonNull = $obj => {
    if ($obj !== null)
        return $obj;
    $obj = new jl_NullPointerException;
    jl_RuntimeException__init_($obj, $rt_s(135));
    $rt_throw($obj);
};
function ju_Arrays$ArrayAsList() {
    ju_AbstractList.call(this);
    this.$array1 = null;
}
let ju_Arrays$ArrayAsList_get = ($this, $index) => {
    return $this.$array1.data[$index];
},
ju_Arrays$ArrayAsList_size = $this => {
    return $this.$array1.data.length;
};
function ru_ContinentalNoise$LandformSample() {
    let a = this; jl_Object.call(a);
    a.$x3 = 0;
    a.$y = 0;
    a.$valid = 0;
    a.$value6 = 0.0;
    a.$island0 = 0;
    a.$islandWidth = 0.0;
    a.$islandSeedX = 0;
    a.$islandSeedZ = 0;
    a.$islandLocalX = 0.0;
    a.$islandLocalZ = 0.0;
    a.$volcano = 0;
    a.$volcanoIsland = 0;
    a.$volcanoKey = Long_ZERO;
    a.$volcanoCenterX = 0.0;
    a.$volcanoCenterZ = 0.0;
    a.$lavaCave = 0;
    a.$lavaCaveKey = Long_ZERO;
    a.$lavaCaveCenterX = 0.0;
    a.$lavaCaveCenterZ = 0.0;
    a.$lavaCaveLocalX = 0.0;
    a.$lavaCaveLocalZ = 0.0;
    a.$taintedLand = 0;
}
let ru_ContinentalNoise$LandformSample__init_0 = ($this, $x0) => {
    return;
},
ru_ContinentalNoise$LandformSample__init_ = var_0 => {
    let var_1 = new ru_ContinentalNoise$LandformSample();
    ru_ContinentalNoise$LandformSample__init_0(var_1, var_0);
    return var_1;
},
ru_ContinentalNoise$LandformSample_access$200 = $x0 => {
    return $x0.$island0;
},
ru_ContinentalNoise$LandformSample_access$300 = $x0 => {
    return $x0.$islandWidth;
},
ru_ContinentalNoise$LandformSample_access$400 = $x0 => {
    return $x0.$islandSeedX;
},
ru_ContinentalNoise$LandformSample_access$500 = $x0 => {
    return $x0.$islandSeedZ;
},
ru_ContinentalNoise$LandformSample_access$600 = $x0 => {
    return $x0.$valid;
},
ru_ContinentalNoise$LandformSample_access$700 = $x0 => {
    return $x0.$x3;
},
ru_ContinentalNoise$LandformSample_access$800 = $x0 => {
    return $x0.$y;
},
ru_ContinentalNoise$LandformSample_access$702 = ($x0, $x1) => {
    $x0.$x3 = $x1;
    return $x1;
},
ru_ContinentalNoise$LandformSample_access$802 = ($x0, $x1) => {
    $x0.$y = $x1;
    return $x1;
},
ru_ContinentalNoise$LandformSample_access$602 = ($x0, $x1) => {
    $x0.$valid = $x1;
    return $x1;
},
ru_ContinentalNoise$LandformSample_access$202 = ($x0, $x1) => {
    $x0.$island0 = $x1;
    return $x1;
},
ru_ContinentalNoise$LandformSample_access$302 = ($x0, $x1) => {
    $x0.$islandWidth = $x1;
    return $x1;
},
ru_ContinentalNoise$LandformSample_access$402 = ($x0, $x1) => {
    $x0.$islandSeedX = $x1;
    return $x1;
},
ru_ContinentalNoise$LandformSample_access$502 = ($x0, $x1) => {
    $x0.$islandSeedZ = $x1;
    return $x1;
},
ru_ContinentalNoise$LandformSample_access$902 = ($x0, $x1) => {
    $x0.$islandLocalX = $x1;
    return $x1;
},
ru_ContinentalNoise$LandformSample_access$1002 = ($x0, $x1) => {
    $x0.$islandLocalZ = $x1;
    return $x1;
},
ru_ContinentalNoise$LandformSample_access$1102 = ($x0, $x1) => {
    $x0.$volcano = $x1;
    return $x1;
},
ru_ContinentalNoise$LandformSample_access$1202 = ($x0, $x1) => {
    $x0.$volcanoIsland = $x1;
    return $x1;
},
ru_ContinentalNoise$LandformSample_access$1302 = ($x0, $x1) => {
    $x0.$volcanoKey = $x1;
    return $x1;
},
ru_ContinentalNoise$LandformSample_access$1402 = ($x0, $x1) => {
    $x0.$volcanoCenterX = $x1;
    return $x1;
},
ru_ContinentalNoise$LandformSample_access$1502 = ($x0, $x1) => {
    $x0.$volcanoCenterZ = $x1;
    return $x1;
},
ru_ContinentalNoise$LandformSample_access$1602 = ($x0, $x1) => {
    $x0.$lavaCave = $x1;
    return $x1;
},
ru_ContinentalNoise$LandformSample_access$1702 = ($x0, $x1) => {
    $x0.$lavaCaveKey = $x1;
    return $x1;
},
ru_ContinentalNoise$LandformSample_access$1802 = ($x0, $x1) => {
    $x0.$lavaCaveCenterX = $x1;
    return $x1;
},
ru_ContinentalNoise$LandformSample_access$1902 = ($x0, $x1) => {
    $x0.$lavaCaveCenterZ = $x1;
    return $x1;
},
ru_ContinentalNoise$LandformSample_access$2002 = ($x0, $x1) => {
    $x0.$lavaCaveLocalX = $x1;
    return $x1;
},
ru_ContinentalNoise$LandformSample_access$2102 = ($x0, $x1) => {
    $x0.$lavaCaveLocalZ = $x1;
    return $x1;
},
ru_ContinentalNoise$LandformSample_access$2202 = ($x0, $x1) => {
    $x0.$taintedLand = $x1;
    return $x1;
},
ru_ContinentalNoise$LandformSample_access$102 = ($x0, $x1) => {
    $x0.$value6 = $x1;
    return $x1;
},
ru_ContinentalNoise$LandformSample_access$1100 = $x0 => {
    return $x0.$volcano;
};
function jl_ThreadLocal() {
    let a = this; jl_Object.call(a);
    a.$map = null;
    a.$initialized = 0;
    a.$value8 = null;
}
let jl_ThreadLocal_NULL = null,
jl_ThreadLocal_$callClinit = () => {
    jl_ThreadLocal_$callClinit = $rt_eraseClinit(jl_ThreadLocal);
    jl_ThreadLocal__clinit_();
},
jl_ThreadLocal__init_ = $this => {
    jl_ThreadLocal_$callClinit();
},
jl_ThreadLocal__init_0 = () => {
    let var_0 = new jl_ThreadLocal();
    jl_ThreadLocal__init_(var_0);
    return var_0;
},
jl_ThreadLocal_get = $this => {
    let $key, $value, var$3, var$4, var$5, var$6, var$7, var$8, var$9, var$10, var$11, var$12, var$13;
    jl_ThreadLocal_$callClinit();
    if (jl_Thread_currentThread() !== jl_Thread_mainThread ? 0 : 1) {
        if (!$this.$initialized) {
            $this.$value8 = $this.$initialValue();
            $this.$initialized = 1;
        }
        jl_ThreadLocal_cleanupMap($this);
        return $this.$value8;
    }
    $key = (jl_Thread_currentThread()).$key1;
    if ($this.$map === null) {
        $value = new ju_WeakHashMap;
        $value.$elementCount0 = 0;
        $value.$elementData0 = $rt_createArray(ju_WeakHashMap$Entry, 16);
        $value.$loadFactor = 7500;
        ju_WeakHashMap_computeMaxSize($value);
        $value.$referenceQueue = jlr_ReferenceQueue__init_();
        $this.$map = $value;
    }
    a: {
        $value = $this.$map;
        ju_WeakHashMap_poll($value);
        if ($key === null) {
            $value = $value.$elementData0.data[0];
            while ($value !== null) {
                if ($value.$isNull) {
                    $value = $value.$value5;
                    break a;
                }
                $value = $value.$next2;
            }
            $value = null;
        } else {
            var$3 = $key.$hashCode0() & 2147483647;
            var$4 = $value.$elementData0.data;
            $value = var$4[var$3 % var$4.length | 0];
            while ($value !== null) {
                if ($key.$equals(jlr_WeakReference_get($value))) {
                    $value = $value.$value5;
                    break a;
                }
                $value = $value.$next2;
            }
            $value = null;
        }
    }
    if ($value === null) {
        $value = $this.$initialValue();
        var$5 = $this.$map;
        var$6 = $value !== null ? $value : jl_ThreadLocal_NULL;
        b: {
            var$7 = var$5;
            ju_WeakHashMap_poll(var$7);
            var$8 = 0;
            if ($key === null) {
                var$9 = var$7.$elementData0.data[0];
                while (var$9 !== null) {
                    if (var$9.$isNull)
                        break b;
                    var$9 = var$9.$next2;
                }
            } else {
                var$3 = $key.$hashCode0() & 2147483647;
                var$4 = var$7.$elementData0.data;
                var$8 = var$3 % var$4.length | 0;
                var$9 = var$4[var$8];
                while (var$9 !== null) {
                    if ($key.$equals(jlr_WeakReference_get(var$9)))
                        break b;
                    var$9 = var$9.$next2;
                }
            }
        }
        if (var$9 !== null)
            var$9.$value5 = var$6;
        else {
            var$7.$modCount1 = var$7.$modCount1 + 1 | 0;
            var$3 = var$7.$elementCount0 + 1 | 0;
            var$7.$elementCount0 = var$3;
            if (var$3 > var$7.$threshold0) {
                var$4 = var$7.$elementData0.data;
                var$10 = var$4.length;
                var$3 = var$10 << 1;
                if (!var$3)
                    var$3 = 1;
                var$11 = $rt_createArray(ju_WeakHashMap$Entry, var$3);
                var$12 = var$11.data;
                var$8 = 0;
                while (var$8 < var$10) {
                    var$5 = var$4[var$8];
                    while (var$5 !== null) {
                        var$13 = var$5.$isNull ? 0 : (var$5.$hash1 & 2147483647) % var$3 | 0;
                        var$9 = var$5.$next2;
                        var$5.$next2 = var$12[var$13];
                        var$12[var$13] = var$5;
                        var$5 = var$9;
                    }
                    var$8 = var$8 + 1 | 0;
                }
                var$7.$elementData0 = var$11;
                ju_WeakHashMap_computeMaxSize(var$7);
                var$8 = $key === null ? 0 : ($key.$hashCode0() & 2147483647) % var$7.$elementData0.data.length | 0;
            }
            var$5 = new ju_WeakHashMap$Entry;
            jlr_WeakReference__init_(var$5, $key, var$7.$referenceQueue);
            var$3 = $key !== null ? 0 : 1;
            var$5.$isNull = var$3;
            var$5.$hash1 = !var$3 ? $key.$hashCode0() : 0;
            var$5.$value5 = var$6;
            var$4 = var$7.$elementData0.data;
            var$5.$next2 = var$4[var$8];
            var$4[var$8] = var$5;
        }
    } else if ($value === jl_ThreadLocal_NULL)
        $value = null;
    jl_ThreadLocal_cleanupMap($this);
    return $value;
},
jl_ThreadLocal_cleanupMap = $this => {
    let var$1;
    var$1 = $this.$map;
    if (var$1 !== null) {
        var$1 = var$1;
        ju_WeakHashMap_poll(var$1);
        if (var$1.$elementCount0 ? 0 : 1)
            $this.$map = null;
    }
},
jl_ThreadLocal__clinit_ = () => {
    jl_ThreadLocal_NULL = new jl_Object;
};
function ru_ContinentalNoise$1() {
    jl_ThreadLocal.call(this);
    this.$this$02 = null;
}
let ru_ContinentalNoise$1_initialValue = $this => {
    return $rt_createDoubleArray(5);
};
function ru_ContinentalNoise$2() {
    jl_ThreadLocal.call(this);
    this.$this$010 = null;
}
function ru_ContinentalNoise$3() {
    jl_ThreadLocal.call(this);
    this.$this$09 = null;
}
let ru_ContinentalNoise$3_initialValue = $this => {
    return $rt_createDoubleArrayFromData([NaN, NaN, 0.0, 0.0]);
};
function ru_ContinentalNoise$4() {
    jl_ThreadLocal.call(this);
    this.$this$05 = null;
}
let ru_ContinentalNoise$4_initialValue = $this => {
    return $rt_createDoubleArray(6);
};
function ru_ContinentalNoise$5() {
    jl_ThreadLocal.call(this);
    this.$this$012 = null;
}
let ru_ContinentalNoise$5_initialValue = $this => {
    return $rt_createDoubleArray(6);
};
function ru_ContinentalNoise$6() {
    jl_ThreadLocal.call(this);
    this.$this$07 = null;
}
let ru_ContinentalNoise$6_initialValue = $this => {
    return $rt_createDoubleArray(6);
};
function ru_ContinentalNoise$7() {
    jl_ThreadLocal.call(this);
    this.$this$06 = null;
}
let ru_ContinentalNoise$7_initialValue = $this => {
    return $rt_createDoubleArrayFromData([NaN, NaN, 0.0, 0.0]);
};
function ru_ContinentalNoise$8() {
    jl_ThreadLocal.call(this);
    this.$this$03 = null;
}
let ru_ContinentalNoise$8_initialValue = $this => {
    return $rt_createDoubleArrayFromData([NaN, NaN, 0.0, 0.0]);
};
function ru_ContinentalNoise$9() {
    jl_ThreadLocal.call(this);
    this.$this$014 = null;
}
let ru_ContinentalNoise$9_initialValue = $this => {
    return $rt_createDoubleArrayFromData([NaN, NaN, 0.0, 0.0]);
},
rc_ContinentalConfig = $rt_classWithoutFields(),
rc_ContinentalConfig_minimumContinentWidth = 0.0,
rc_ContinentalConfig_maximumContinentWidth = 0.0,
rc_ContinentalConfig_averageOceanWidth = 0.0,
rc_ContinentalConfig_minimumOceanWidth = 0.0,
rc_ContinentalConfig_maximumOceanFraction = 0.0,
rc_ContinentalConfig_minimumIslandWidth = 0.0,
rc_ContinentalConfig_maximumIslandWidth = 0.0,
rc_ContinentalConfig_islandPlacementChance = 0.0,
rc_ContinentalConfig_largeIslandVolcanoChance = 0.0,
rc_ContinentalConfig_averageLandmarksPerTypeAndContinent = 0.0,
rc_ContinentalConfig_biomeSizeMultiplier = 0.0,
rc_ContinentalConfig_perContinentTaintedLand = 0,
rc_ContinentalConfig_averageTaintedLandPerContinent = 0.0,
rc_ContinentalConfig_$callClinit = () => {
    rc_ContinentalConfig_$callClinit = $rt_eraseClinit(rc_ContinentalConfig);
    rc_ContinentalConfig__clinit_();
},
rc_ContinentalConfig__clinit_ = () => {
    rc_ContinentalConfig_minimumContinentWidth = 2700.0;
    rc_ContinentalConfig_maximumContinentWidth = 2700.0;
    rc_ContinentalConfig_averageOceanWidth = 100.0;
    rc_ContinentalConfig_minimumOceanWidth = 50.0;
    rc_ContinentalConfig_maximumOceanFraction = 0.4000000059604645;
    rc_ContinentalConfig_minimumIslandWidth = 300.0;
    rc_ContinentalConfig_maximumIslandWidth = 600.0;
    rc_ContinentalConfig_islandPlacementChance = 0.30000001192092896;
    rc_ContinentalConfig_largeIslandVolcanoChance = 0.15000000596046448;
    rc_ContinentalConfig_averageLandmarksPerTypeAndContinent = 0.25;
    rc_ContinentalConfig_biomeSizeMultiplier = 1.0;
    rc_ContinentalConfig_perContinentTaintedLand = 1;
    rc_ContinentalConfig_averageTaintedLandPerContinent = 0.75;
},
ru_NoiseGenerator = $rt_classWithoutFields(0);
function ru_PerlinNoise() {
    let a = this; jl_Object.call(a);
    a.$rand1 = null;
    a.$B = 4096;
    a.$BM = 255;
    a.$N = 4096;
    a.$NP = 12;
    a.$NM = 4095;
    a.$DEFAULT_SAMPLE_SIZE = 256;
    a.$LOG_HALF = 0.0;
    a.$p_imp = null;
    a.$p = null;
    a.$g3 = null;
    a.$g2 = null;
    a.$g1 = null;
}
let ru_PerlinNoise__init_0 = ($this, $seed) => {
    let $i, $k, $j, var$5;
    $this.$B = 4096;
    $this.$BM = 255;
    $this.$N = 4096;
    $this.$NP = 12;
    $this.$NM = 4095;
    $this.$DEFAULT_SAMPLE_SIZE = 256;
    $this.$LOG_HALF = Math.fround(jl_Math_log(0.5));
    $this.$p_imp = $rt_createIntArray(512);
    $this.$rand1 = aw_JavaRandom__init_($seed);
    $i = 0;
    while ($i < 256) {
        $this.$p_imp.data[$i] = $i;
        $i = $i + 1 | 0;
    }
    while (true) {
        $i = $i + (-1) | 0;
        if ($i <= 0)
            break;
        $k = $this.$p_imp.data[$i];
        $j = Long_lo(Long_and(aw_JavaRandom_nextLong($this.$rand1), Long_fromInt(256)));
        var$5 = $this.$p_imp.data;
        var$5[$i] = var$5[$j];
        var$5[$j] = $k;
    }
    ru_PerlinNoise_initPerlin1($this);
},
ru_PerlinNoise__init_ = var_0 => {
    let var_1 = new ru_PerlinNoise();
    ru_PerlinNoise__init_0(var_1, var_0);
    return var_1;
},
ru_PerlinNoise_noise1 = ($this, $x) => {
    let var$2, $bx0, $bx1, $rx0, $rx1;
    $x = jl_Math_abs(Math.fround($x + 4096.0));
    var$2 = $x | 0;
    $bx0 = var$2 & 255;
    $bx1 = ($bx0 + 1 | 0) & 255;
    $rx0 = Math.fround($x - Math.fround(var$2));
    $rx1 = Math.fround($rx0 - 1.0);
    return ru_PerlinNoise_lerp($this, ru_PerlinNoise_sCurve($this, $rx0), Math.fround($rx0 * $this.$g1.data[$this.$p.data[$bx0]]), Math.fround($rx1 * $this.$g1.data[$this.$p.data[$bx1]]));
},
ru_PerlinNoise_noise2 = ($this, $x, $y) => {
    let $j, $bx0, $bx1, $rx0, $rx1, $by0, $by1, $ry0, $ry1, var$12, $i, $b00, $b10, $b01, $b11, $sx, $sy, $u, $a;
    $x = jl_Math_abs(Math.fround($x + 4096.0));
    $j = $x | 0;
    $bx0 = $j & 255;
    $bx1 = ($bx0 + 1 | 0) & 255;
    $rx0 = Math.fround($x - Math.fround($j));
    $rx1 = Math.fround($rx0 - 1.0);
    $x = jl_Math_abs(Math.fround($y + 4096.0));
    $j = $x | 0;
    $by0 = $j & 255;
    $by1 = ($by0 + 1 | 0) & 255;
    $ry0 = Math.fround($x - Math.fround($j));
    $ry1 = Math.fround($ry0 - 1.0);
    var$12 = $this.$p.data;
    $i = var$12[$bx0];
    $j = var$12[$bx1];
    $b00 = var$12[$i + $by0 | 0];
    $b10 = var$12[$j + $by0 | 0];
    $b01 = var$12[$i + $by1 | 0];
    $b11 = var$12[$j + $by1 | 0];
    $sx = ru_PerlinNoise_sCurve($this, $rx0);
    $sy = ru_PerlinNoise_sCurve($this, $ry0);
    var$12 = $this.$g2.data;
    $j = $b00 * 2 | 0;
    $u = Math.fround(Math.fround($rx0 * var$12[$j]) + Math.fround($ry0 * $this.$g2.data[$j + 1 | 0]));
    var$12 = $this.$g2.data;
    $j = $b10 * 2 | 0;
    $a = ru_PerlinNoise_lerp($this, $sx, $u, Math.fround(Math.fround($rx1 * var$12[$j]) + Math.fround($ry0 * $this.$g2.data[$j + 1 | 0])));
    var$12 = $this.$g2.data;
    $j = $b01 * 2 | 0;
    $y = Math.fround(Math.fround($rx0 * var$12[$j]) + Math.fround($ry1 * $this.$g2.data[$j + 1 | 0]));
    var$12 = $this.$g2.data;
    $j = $b11 * 2 | 0;
    return ru_PerlinNoise_lerp($this, $sy, $a, ru_PerlinNoise_lerp($this, $sx, $y, Math.fround(Math.fround($rx1 * var$12[$j]) + Math.fround($ry1 * $this.$g2.data[$j + 1 | 0]))));
},
ru_PerlinNoise_noise3 = ($this, $x, $y, $z) => {
    let $i, $bx0, $bx1, $rx0, $rx1, $by0, $by1, $ry0, $ry1, $bz0, $bz1, $rz0, $rz1, var$17, $j, $b00, $b10, $b01, $b11, $d, $sy, $sz, $gi, $u, $a, $c;
    $x = jl_Math_abs(Math.fround($x + 4096.0));
    $i = $x | 0;
    $bx0 = $i & 255;
    $bx1 = ($bx0 + 1 | 0) & 255;
    $rx0 = Math.fround($x - Math.fround($i));
    $rx1 = Math.fround($rx0 - 1.0);
    $x = jl_Math_abs(Math.fround($y + 4096.0));
    $i = $x | 0;
    $by0 = $i & 255;
    $by1 = ($by0 + 1 | 0) & 255;
    $ry0 = Math.fround($x - Math.fround($i));
    $ry1 = Math.fround($ry0 - 1.0);
    $x = jl_Math_abs(Math.fround($z + 4096.0));
    $i = $x | 0;
    $bz0 = $i & 255;
    $bz1 = ($bz0 + 1 | 0) & 255;
    $rz0 = Math.fround($x - Math.fround($i));
    $rz1 = Math.fround($rz0 - 1.0);
    var$17 = $this.$p.data;
    $i = var$17[$bx0];
    $j = var$17[$bx1];
    $b00 = var$17[$i + $by0 | 0];
    $b10 = var$17[$j + $by0 | 0];
    $b01 = var$17[$i + $by1 | 0];
    $b11 = var$17[$j + $by1 | 0];
    $d = ru_PerlinNoise_sCurve($this, $rx0);
    $sy = ru_PerlinNoise_sCurve($this, $ry0);
    $sz = ru_PerlinNoise_sCurve($this, $rz0);
    $gi = ($b00 + $bz0 | 0) * 3 | 0;
    $u = Math.fround(Math.fround(Math.fround($rx0 * $this.$g3.data[$gi]) + Math.fround($ry0 * $this.$g3.data[$gi + 1 | 0])) + Math.fround($rz0 * $this.$g3.data[$gi + 2 | 0]));
    $i = ($b10 + $bz0 | 0) * 3 | 0;
    $a = ru_PerlinNoise_lerp($this, $d, $u, Math.fround(Math.fround(Math.fround($rx1 * $this.$g3.data[$i]) + Math.fround($ry0 * $this.$g3.data[$i + 1 | 0])) + Math.fround($rz0 * $this.$g3.data[$i + 2 | 0])));
    $i = ($b01 + $bz0 | 0) * 3 | 0;
    $x = Math.fround(Math.fround(Math.fround($rx0 * $this.$g3.data[$i]) + Math.fround($ry1 * $this.$g3.data[$i + 1 | 0])) + Math.fround($rz0 * $this.$g3.data[$i + 2 | 0]));
    $i = ($b11 + $bz0 | 0) * 3 | 0;
    $c = ru_PerlinNoise_lerp($this, $sy, $a, ru_PerlinNoise_lerp($this, $d, $x, Math.fround(Math.fround(Math.fround($rx1 * $this.$g3.data[$i]) + Math.fround($ry1 * $this.$g3.data[$i + 1 | 0])) + Math.fround($rz0 * $this.$g3.data[$i + 2 | 0]))));
    $bx0 = ($b00 + $bz1 | 0) * 3 | 0;
    $x = Math.fround(Math.fround(Math.fround($rx0 * $this.$g3.data[$bx0]) + Math.fround($ry0 * $this.$g3.data[$bx0 + 1 | 0])) + Math.fround($rz1 * $this.$g3.data[$bx0 + 2 | 0]));
    $i = ($b10 + $bz1 | 0) * 3 | 0;
    $x = ru_PerlinNoise_lerp($this, $d, $x, Math.fround(Math.fround(Math.fround($rx1 * $this.$g3.data[$i]) + Math.fround($ry0 * $this.$g3.data[$i + 1 | 0])) + Math.fround($rz1 * $this.$g3.data[$i + 2 | 0])));
    $i = ($b01 + $bz1 | 0) * 3 | 0;
    $rz0 = Math.fround(Math.fround(Math.fround($rx0 * $this.$g3.data[$i]) + Math.fround($ry1 * $this.$g3.data[$i + 1 | 0])) + Math.fround($rz1 * $this.$g3.data[$i + 2 | 0]));
    $i = ($b11 + $bz1 | 0) * 3 | 0;
    return ru_PerlinNoise_lerp($this, $sz, $c, ru_PerlinNoise_lerp($this, $sy, $x, ru_PerlinNoise_lerp($this, $d, $rz0, Math.fround(Math.fround(Math.fround($rx1 * $this.$g3.data[$i]) + Math.fround($ry1 * $this.$g3.data[$i + 1 | 0])) + Math.fround($rz1 * $this.$g3.data[$i + 2 | 0])))));
},
ru_PerlinNoise_lerp = ($this, $t, $a, $b) => {
    return Math.fround($a + Math.fround($t * Math.fround($b - $a)));
},
ru_PerlinNoise_sCurve = ($this, $t) => {
    return Math.fround(Math.fround($t * $t) * Math.fround(3.0 - Math.fround(2.0 * $t)));
},
ru_PerlinNoise_initPerlin1 = $this => {
    let $i, $j, var$3, $k, var$5, var$6, var$7, var$8;
    $this.$p = $rt_createIntArray(8194);
    $this.$g3 = $rt_createFloatArray(24582);
    $this.$g2 = $rt_createFloatArray(16388);
    $this.$g1 = $rt_createFloatArray(8194);
    $i = 0;
    while ($i < 4096) {
        $this.$p.data[$i] = $i;
        $this.$g1.data[$i] = Math.fround(Math.fround(aw_JavaRandom_nextDouble($this.$rand1) * 2.147483647E9 % 8192.0 - 4096.0) / 4096.0);
        $j = 0;
        while ($j < 2) {
            $this.$g2.data[($i * 2 | 0) + $j | 0] = Math.fround(Math.fround(aw_JavaRandom_nextDouble($this.$rand1) * 2.147483647E9 % 8192.0 - 4096.0) / 4096.0);
            $j = $j + 1 | 0;
        }
        var$3 = $this.$g2.data;
        $k = $i * 2 | 0;
        var$5 = Math.fround(var$3[$k] * var$3[$k]);
        $j = $k + 1 | 0;
        var$6 = Math.fround(1.0 / jl_Math_sqrt(Math.fround(var$5 + Math.fround(var$3[$j] * var$3[$j]))));
        var$3[$k] = Math.fround(var$3[$k] * var$6);
        var$3[$j] = Math.fround(var$3[$j] * var$6);
        $k = 0;
        while ($k < 3) {
            $this.$g3.data[($i * 3 | 0) + $k | 0] = Math.fround(Math.fround(aw_JavaRandom_nextDouble($this.$rand1) * 2.147483647E9 % 8192.0 - 4096.0) / 4096.0);
            $k = $k + 1 | 0;
        }
        var$3 = $this.$g3.data;
        $k = $i * 3 | 0;
        var$5 = Math.fround(var$3[$k] * var$3[$k]);
        $j = $k + 1 | 0;
        var$5 = Math.fround(var$5 + Math.fround(var$3[$j] * var$3[$j]));
        var$7 = $k + 2 | 0;
        var$6 = Math.fround(1.0 / jl_Math_sqrt(Math.fround(var$5 + Math.fround(var$3[var$7] * var$3[var$7]))));
        var$3[$k] = Math.fround(var$3[$k] * var$6);
        var$3[$j] = Math.fround(var$3[$j] * var$6);
        var$3[var$7] = Math.fround(var$3[var$7] * var$6);
        $i = $i + 1 | 0;
    }
    while (true) {
        $i = $i + (-1) | 0;
        if ($i <= 0)
            break;
        $k = $this.$p.data[$i];
        $j = aw_JavaRandom_nextDouble($this.$rand1) * 2.147483647E9 % 4096.0 | 0;
        var$3 = $this.$p.data;
        var$3[$i] = var$3[$j];
        var$3[$j] = $k;
    }
    $k = 0;
    while ($k < 4098) {
        var$3 = $this.$p.data;
        $i = 4096 + $k | 0;
        var$3[$i] = var$3[$k];
        var$3 = $this.$g1.data;
        var$3[$i] = var$3[$k];
        $j = 0;
        var$8 = $i * 2 | 0;
        while ($j < 2) {
            var$3 = $this.$g2.data;
            var$3[var$8 + $j | 0] = var$3[($k * 2 | 0) + $j | 0];
            $j = $j + 1 | 0;
        }
        $j = 0;
        var$7 = $i * 3 | 0;
        while ($j < 3) {
            var$3 = $this.$g3.data;
            var$3[var$7 + $j | 0] = var$3[($k * 3 | 0) + $j | 0];
            $j = $j + 1 | 0;
        }
        $k = $k + 1 | 0;
    }
};
function ru_PoissonPointNoise() {
    let a = this; jl_Object.call(a);
    a.$seed3 = Long_ZERO;
    a.$minimumDistance = 0.0;
    a.$minimumDistanceSquared = 0.0;
    a.$cellSize = 0.0;
    a.$neighbourCells = 0;
    a.$rounds = 0;
    a.$cells = null;
    a.$regions1 = null;
}
let ru_PoissonPointNoise__init_0 = ($this, $seed, $minimumDistance, $rounds) => {
    let var$4, var$5;
    $this.$cells = gtmh_TLongObjectHashMap__init_();
    var$4 = new ru_PoissonPointNoise$1;
    var$4.$this$013 = $this;
    ju_LinkedHashMap__init_(var$4, 129, 1.0, 0);
    $this.$regions1 = var$4;
    if ($minimumDistance > 0.0 && $rounds >= 1) {
        $this.$seed3 = $seed;
        $this.$minimumDistance = $minimumDistance;
        $this.$minimumDistanceSquared = $minimumDistance * $minimumDistance;
        var$5 = $minimumDistance / 1.4142135623730951;
        $this.$cellSize = var$5;
        $this.$neighbourCells = (jl_Math_ceil($minimumDistance / var$5) | 0) + 1 | 0;
        $this.$rounds = $rounds;
        return;
    }
    var$4 = new jl_IllegalArgumentException;
    jl_RuntimeException__init_(var$4, $rt_s(136));
    $rt_throw(var$4);
},
ru_PoissonPointNoise__init_ = (var_0, var_1, var_2) => {
    let var_3 = new ru_PoissonPointNoise();
    ru_PoissonPointNoise__init_0(var_3, var_0, var_1, var_2);
    return var_3;
},
ru_PoissonPointNoise_sample = ($this, $x, $z, $output) => {
    let $queryCellX, $queryCellZ, $best, $bestSquared, var$8, var$9, $candidate, $dx, $dz, $distanceSquared;
    $queryCellX = ru_PoissonPointNoise_floor($this, $x / $this.$cellSize);
    $queryCellZ = ru_PoissonPointNoise_floor($this, $z / $this.$cellSize);
    $best = null;
    $bestSquared = Infinity;
    var$8 = (ru_PoissonPointNoise_region($this, $queryCellX, $queryCellZ)).data;
    $queryCellZ = var$8.length;
    var$9 = 0;
    while (var$9 < $queryCellZ) {
        $candidate = var$8[var$9];
        $dx = $candidate.$x - $x;
        $dz = $candidate.$z - $z;
        $distanceSquared = $dx * $dx + $dz * $dz;
        if ($distanceSquared < $bestSquared) {
            $bestSquared = $distanceSquared;
            $best = $candidate;
        }
        var$9 = var$9 + 1 | 0;
    }
    $output = $output.data;
    $output[0] = jl_Math_sqrt($bestSquared);
    $output[1] = $best.$cellX;
    $output[2] = $best.$cellZ;
    $output[3] = $best.$x;
    $output[4] = $best.$z;
    if ($output.length > 5)
        $output[5] = $best.$round1;
},
ru_PoissonPointNoise_getCandidate = ($this, $cellX, $cellZ, $round, $output) => {
    let $candidate;
    $output = $output.data;
    $candidate = ru_PoissonPointNoise_candidate($this, $cellX, $cellZ, $round);
    $output[0] = $candidate.$x;
    $output[1] = $candidate.$z;
},
ru_PoissonPointNoise_region = ($this, $queryCellX, $queryCellZ) => {
    let $key, $accepted, $candidate, $cached, $upperBoundSquared, $ring, var$9, var$10, var$11, $offsetZ, $offsetX, $cellX, $cellZ, $round, $unsearchedDistance, var$18, var$19, var$20, var$21, $result;
    jl_Object_monitorEnterSync($this);
    try {
        $key = ru_PoissonPointNoise_cellKey($this, $queryCellX, $queryCellZ);
        $accepted = $this.$regions1;
        $candidate = jl_Long_valueOf($key);
        $cached = ju_LinkedHashMap_get($accepted, $candidate);
        if ($cached !== null)
            return $cached;
        $accepted = ju_ArrayList__init_();
        $upperBoundSquared = Infinity;
        $ring = 0;
        var$9 = $queryCellX;
        var$10 = $queryCellZ;
        while (true) {
            var$11 =  -$ring | 0;
            $offsetZ = var$11;
            while ($offsetZ <= $ring) {
                $offsetX = var$11;
                while ($offsetX <= $ring) {
                    if (!($ring && jl_Math_abs0($offsetX) != $ring && jl_Math_abs0($offsetZ) != $ring)) {
                        $cellX = $queryCellX + $offsetX | 0;
                        $cellZ = $queryCellZ + $offsetZ | 0;
                        $round = 0;
                        while ($round < $this.$rounds) {
                            $candidate = ru_PoissonPointNoise_candidate($this, $cellX, $cellZ, $round);
                            if (ru_PoissonPointNoise_isAccepted($this, $candidate)) {
                                ju_ArrayList_add($accepted, $candidate);
                                $unsearchedDistance = $this.$cellSize;
                                var$18 = var$9 * $unsearchedDistance;
                                var$19 = var$18 + $unsearchedDistance;
                                var$20 = var$10 * $unsearchedDistance;
                                var$21 = var$20 + $unsearchedDistance;
                                var$18 = jl_Math_max1(jl_Math_abs1($candidate.$x - var$18), jl_Math_abs1($candidate.$x - var$19));
                                $unsearchedDistance = jl_Math_max1(jl_Math_abs1($candidate.$z - var$20), jl_Math_abs1($candidate.$z - var$21));
                                $upperBoundSquared = jl_Math_min1($upperBoundSquared, var$18 * var$18 + $unsearchedDistance * $unsearchedDistance);
                            }
                            $round = $round + 1 | 0;
                        }
                    }
                    $offsetX = $offsetX + 1 | 0;
                }
                $offsetZ = $offsetZ + 1 | 0;
            }
            $unsearchedDistance = $ring * $this.$cellSize;
            $candidate = $accepted;
            if (!ju_AbstractCollection_isEmpty($candidate) && $unsearchedDistance * $unsearchedDistance >= $upperBoundSquared)
                break;
            $ring = $ring + 1 | 0;
        }
        $result = ju_AbstractCollection_toArray($candidate, $rt_createArray(ru_PoissonPointNoise$Candidate, $accepted.$size0));
        $accepted = $this.$regions1;
        $candidate = jl_Long_valueOf($key);
        ju_LinkedHashMap_put($accepted, $candidate, $result);
        return $result;
    } finally {
        jl_Object_monitorExitSync($this);
    }
},
ru_PoissonPointNoise_isAccepted = ($this, $candidate) => {
    let $offsetZ, var$3, $offsetX, $neighbour;
    $offsetZ = $candidate.$accepted;
    if ($offsetZ)
        return $offsetZ <= 0 ? 0 : 1;
    if (!ru_PoissonPointNoise_isClearOfEarlierRounds($this, $candidate)) {
        $candidate.$accepted = (-1);
        return 0;
    }
    $offsetZ =  -$this.$neighbourCells | 0;
    while (true) {
        var$3 = $this.$neighbourCells;
        if ($offsetZ > var$3)
            break;
        $offsetX =  -var$3 | 0;
        while ($offsetX <= $this.$neighbourCells) {
            if (!(!$offsetX && !$offsetZ)) {
                $neighbour = ru_PoissonPointNoise_candidate($this, $candidate.$cellX + $offsetX | 0, $candidate.$cellZ + $offsetZ | 0, $candidate.$round1);
                if (ru_PoissonPointNoise_withinDistance($this, $candidate, $neighbour)) {
                    a: {
                        b: {
                            var$3 = jl_Long_compareUnsigned($neighbour.$priority0, $candidate.$priority0);
                            if (var$3 >= 0) {
                                if (var$3)
                                    break b;
                                if (Long_ge(ru_PoissonPointNoise_cellKey($this, $neighbour.$cellX, $neighbour.$cellZ), ru_PoissonPointNoise_cellKey($this, $candidate.$cellX, $candidate.$cellZ)))
                                    break b;
                            }
                            var$3 = 1;
                            break a;
                        }
                        var$3 = 0;
                    }
                    if (var$3 && ru_PoissonPointNoise_isClearOfEarlierRounds($this, $neighbour)) {
                        $candidate.$accepted = (-1);
                        return 0;
                    }
                }
            }
            $offsetX = $offsetX + 1 | 0;
        }
        $offsetZ = $offsetZ + 1 | 0;
    }
    $candidate.$accepted = 1;
    return 1;
},
ru_PoissonPointNoise_isClearOfEarlierRounds = ($this, $candidate) => {
    let $round, $offsetZ, var$4, $offsetX, $earlier;
    $round = 0;
    while ($round < $candidate.$round1) {
        $offsetZ =  -$this.$neighbourCells | 0;
        while (true) {
            var$4 = $this.$neighbourCells;
            if ($offsetZ > var$4)
                break;
            $offsetX =  -var$4 | 0;
            while ($offsetX <= $this.$neighbourCells) {
                $earlier = ru_PoissonPointNoise_candidate($this, $candidate.$cellX + $offsetX | 0, $candidate.$cellZ + $offsetZ | 0, $round);
                if (ru_PoissonPointNoise_withinDistance($this, $candidate, $earlier) && ru_PoissonPointNoise_isAccepted($this, $earlier))
                    return 0;
                $offsetX = $offsetX + 1 | 0;
            }
            $offsetZ = $offsetZ + 1 | 0;
        }
        $round = $round + 1 | 0;
    }
    return 1;
},
ru_PoissonPointNoise_withinDistance = ($this, $left, $right) => {
    let $dx, $dz;
    $dx = $left.$x - $right.$x;
    $dz = $left.$z - $right.$z;
    return !($dx * $dx + $dz * $dz < $this.$minimumDistanceSquared) ? 0 : 1;
},
ru_PoissonPointNoise_candidate = ($this, $cellX, $cellZ, $round) => {
    let $key, $cell, $candidate, $salt, $x, $z;
    $key = ru_PoissonPointNoise_cellKey($this, $cellX, $cellZ);
    $cell = gtmh_TLongObjectHashMap_get($this.$cells, $key);
    if ($cell === null) {
        if (gtmh_TLongObjectHashMap_size($this.$cells) >= 32768)
            gtmh_TLongObjectHashMap_clear($this.$cells);
        $cell = new ru_PoissonPointNoise$Cell;
        $cell.$candidates0 = $rt_createArray(ru_PoissonPointNoise$Candidate, $this.$rounds);
        gtmh_TLongObjectHashMap_put($this.$cells, $key, $cell);
    }
    $candidate = $cell.$candidates0.data[$round];
    if ($candidate === null) {
        $salt = $round * 3 | 0;
        $x = ($cellX + ru_PoissonPointNoise_unit($this, ru_PoissonPointNoise_hash($this, $cellX, $cellZ, $salt))) * $this.$cellSize;
        $z = ($cellZ + ru_PoissonPointNoise_unit($this, ru_PoissonPointNoise_hash($this, $cellX, $cellZ, $salt + 1 | 0))) * $this.$cellSize;
        $candidate = new ru_PoissonPointNoise$Candidate;
        $key = ru_PoissonPointNoise_hash($this, $cellX, $cellZ, $salt + 2 | 0);
        $candidate.$cellX = $cellX;
        $candidate.$cellZ = $cellZ;
        $candidate.$round1 = $round;
        $candidate.$x = $x;
        $candidate.$z = $z;
        $candidate.$priority0 = $key;
        $cell.$candidates0.data[$round] = $candidate;
    }
    return $candidate;
},
ru_PoissonPointNoise_hash = ($this, $cellX, $cellZ, $salt) => {
    let $value;
    $value = Long_xor(Long_xor(Long_xor($this.$seed3, Long_mul(Long_fromInt($cellX), (341873128712n))), Long_mul(Long_fromInt($cellZ), (132897987541n))), Long_mul(Long_fromInt($salt), Long_fromInt(42317861)));
    $value = Long_mul(Long_xor($value, Long_shru($value, 33)), (-49064778989728563n));
    $value = Long_mul(Long_xor($value, Long_shru($value, 33)), (-4265267296055464877n));
    return Long_xor($value, Long_shru($value, 33));
},
ru_PoissonPointNoise_unit = ($this, $value) => {
    return Long_toNumber(Long_shru($value, 11)) * 1.1102230246251565E-16;
},
ru_PoissonPointNoise_cellKey = ($this, $cellX, $cellZ) => {
    return Long_or(Long_and(Long_fromInt($cellX), (4294967295n)), Long_shl(Long_fromInt($cellZ), 32));
},
ru_PoissonPointNoise_floor = ($this, $value) => {
    let $integer;
    $integer = $value | 0;
    if ($value < $integer)
        $integer = $integer - 1 | 0;
    return $integer;
};
function ru_IslandPointNoise() {
    let a = this; jl_Object.call(a);
    a.$seed5 = Long_ZERO;
    a.$continents0 = null;
    a.$maximumContinentWidth = 0.0;
    a.$minimumIslandWidth0 = 0.0;
    a.$islandWidthRange0 = 0.0;
    a.$maximumIslandWidth0 = 0.0;
    a.$minimumOceanWidth = 0.0;
    a.$placementChance = 0.0;
    a.$islandSearchCells = 0;
    a.$neighbourCells0 = 0;
    a.$candidates = null;
    a.$regions0 = null;
    a.$point0 = null;
    a.$nearestContinent0 = null;
}
let ru_IslandPointNoise_sample = ($this, $x, $z, $output) => {
    let $cellX, $cellZ, $best, $bestWidth, $bestX, $bestZ, var$10, var$11, $candidate, var$13, var$14, var$15, var$16, var$17, var$18, var$19, var$20, var$21, $distanceSquared, $value, $dx, $dz, $improvementRadius;
    jl_Object_monitorEnterSync($this);
    try {
        $cellX = ru_IslandPointNoise_floor($this, $x / $this.$continents0.$cellSize);
        $cellZ = ru_IslandPointNoise_floor($this, $z / $this.$continents0.$cellSize);
        $best = (-1.7976931348623157E308);
        $bestWidth = 0.0;
        $bestX = 0.0;
        $bestZ = 0.0;
        var$10 = ru_IslandPointNoise_cellKey($this, $cellX, $cellZ);
        var$11 = gtmh_TLongObjectHashMap_get($this.$regions0, var$10);
        if (var$11 === null) {
            if (gtmh_TLongObjectHashMap_size($this.$regions0) >= 32768)
                gtmh_TLongObjectHashMap_clear($this.$regions0);
            $candidate = ju_ArrayList__init_();
            var$13 =  -$this.$islandSearchCells | 0;
            while (true) {
                var$14 = $this.$islandSearchCells;
                if (var$13 > var$14)
                    break;
                var$15 =  -var$14 | 0;
                while (var$15 <= $this.$islandSearchCells) {
                    var$16 = 0;
                    while (var$16 < $this.$continents0.$rounds) {
                        a: {
                            var$17 = ru_IslandPointNoise_candidate($this, $cellX + var$15 | 0, $cellZ + var$13 | 0, var$16);
                            var$14 = var$17.$identified;
                            if (var$14)
                                var$14 = var$14 <= 0 ? 0 : 1;
                            else if (!ru_IslandPointNoise_isHoleCandidate($this, var$17)) {
                                var$17.$identified = (-1);
                                var$14 = 0;
                            } else {
                                var$18 =  -$this.$neighbourCells0 | 0;
                                while (true) {
                                    var$14 = $this.$neighbourCells0;
                                    if (var$18 > var$14)
                                        break;
                                    var$19 =  -var$14 | 0;
                                    while (var$19 <= $this.$neighbourCells0) {
                                        var$20 = 0;
                                        while (var$20 < $this.$continents0.$rounds) {
                                            var$21 = ru_IslandPointNoise_candidate($this, var$17.$cellX0 + var$19 | 0, var$17.$cellZ0 + var$18 | 0, var$20);
                                            if (var$21 !== var$17 && ru_IslandPointNoise_isHoleCandidate($this, var$21)) {
                                                $distanceSquared = var$17.$x0 - var$21.$x0;
                                                $value = var$17.$z0 - var$21.$z0;
                                                $dx = var$17.$width + var$21.$width + $this.$minimumOceanWidth;
                                                if ((!($distanceSquared * $distanceSquared + $value * $value < $dx * $dx) ? 0 : 1) && jl_Long_compareUnsigned(var$21.$priority, var$17.$priority) < 0) {
                                                    var$17.$identified = (-1);
                                                    var$14 = 0;
                                                    break a;
                                                }
                                            }
                                            var$20 = var$20 + 1 | 0;
                                        }
                                        var$19 = var$19 + 1 | 0;
                                    }
                                    var$18 = var$18 + 1 | 0;
                                }
                                var$17.$identified = 1;
                                var$14 = 1;
                            }
                        }
                        if (var$14 && ru_IslandPointNoise_unit($this, ru_IslandPointNoise_hash($this, var$17.$cellX0, var$17.$cellZ0, (var$17.$round2 * 4 | 0) + 3 | 0)) < $this.$placementChance ? 1 : 0)
                            ju_ArrayList_add($candidate, var$17);
                        var$16 = var$16 + 1 | 0;
                    }
                    var$15 = var$15 + 1 | 0;
                }
                var$13 = var$13 + 1 | 0;
            }
            var$11 = $rt_createArray(ru_IslandPointNoise$IslandCandidate, $candidate.$size0);
            var$11 = ju_AbstractCollection_toArray($candidate, var$11);
            gtmh_TLongObjectHashMap_put($this.$regions0, var$10, var$11);
        }
        var$11 = var$11.data;
        var$13 = var$11.length;
        var$14 = 0;
        while (var$14 < var$13) {
            b: {
                $candidate = var$11[var$14];
                $dx = $x - $candidate.$x0;
                $dz = $z - $candidate.$z0;
                $distanceSquared = $dx * $dx + $dz * $dz;
                if ($best !== (-1.7976931348623157E308)) {
                    $improvementRadius = $candidate.$width - $best;
                    if ($improvementRadius <= 0.0)
                        break b;
                    if ($distanceSquared >= $improvementRadius * $improvementRadius)
                        break b;
                }
                $value = $candidate.$width - jl_Math_sqrt($distanceSquared);
                if ($value > $best) {
                    $bestWidth = $candidate.$width;
                    $bestX = $candidate.$x0;
                    $bestZ = $candidate.$z0;
                    $best = $value;
                }
            }
            var$14 = var$14 + 1 | 0;
        }
        $output = $output.data;
        $output[0] = $best;
        $output[1] = $bestWidth;
        $output[2] = $bestX;
        $output[3] = $bestZ;
    } finally {
        jl_Object_monitorExitSync($this);
    }
},
ru_IslandPointNoise_isHoleCandidate = ($this, $candidate) => {
    let var$2, var$3, $requiredClearance;
    var$2 = $candidate.$hole;
    if (var$2)
        return var$2 <= 0 ? 0 : 1;
    var$3 = $this.$continents0;
    if (ru_PoissonPointNoise_isAccepted(var$3, ru_PoissonPointNoise_candidate(var$3, $candidate.$cellX0, $candidate.$cellZ0, $candidate.$round2))) {
        $candidate.$hole = (-1);
        return 0;
    }
    ru_PoissonPointNoise_sample($this.$continents0, $candidate.$x0, $candidate.$z0, $this.$nearestContinent0);
    $requiredClearance = $this.$maximumContinentWidth + $candidate.$width + $this.$minimumOceanWidth;
    var$2 = !($this.$nearestContinent0.data[0] >= $requiredClearance) ? (-1) : 1;
    $candidate.$hole = var$2;
    return var$2 <= 0 ? 0 : 1;
},
ru_IslandPointNoise_candidate = ($this, $cellX, $cellZ, $round) => {
    let $key, $cell, $candidate, var$7, var$8, $width, var$10, var$11;
    $key = ru_IslandPointNoise_cellKey($this, $cellX, $cellZ);
    $cell = gtmh_TLongObjectHashMap_get($this.$candidates, $key);
    if ($cell === null) {
        if (gtmh_TLongObjectHashMap_size($this.$candidates) >= 32768)
            gtmh_TLongObjectHashMap_clear($this.$candidates);
        $cell = $rt_createArray(ru_IslandPointNoise$IslandCandidate, $this.$continents0.$rounds);
        gtmh_TLongObjectHashMap_put($this.$candidates, $key, $cell);
    }
    $cell = $cell.data;
    $candidate = $cell[$round];
    if ($candidate === null) {
        ru_PoissonPointNoise_getCandidate($this.$continents0, $cellX, $cellZ, $round, $this.$point0);
        var$7 = $this.$minimumIslandWidth0;
        var$8 = $round * 4 | 0;
        $width = var$7 + ru_IslandPointNoise_unit($this, ru_IslandPointNoise_hash($this, $cellX, $cellZ, var$8)) * $this.$islandWidthRange0;
        $candidate = new ru_IslandPointNoise$IslandCandidate;
        var$10 = $this.$point0.data;
        var$7 = var$10[0];
        var$11 = var$10[1];
        $key = ru_IslandPointNoise_hash($this, $cellX, $cellZ, var$8 + 1 | 0);
        $candidate.$cellX0 = $cellX;
        $candidate.$cellZ0 = $cellZ;
        $candidate.$round2 = $round;
        $candidate.$x0 = var$7;
        $candidate.$z0 = var$11;
        $candidate.$width = $width;
        $candidate.$priority = $key;
        $cell[$round] = $candidate;
    }
    return $candidate;
},
ru_IslandPointNoise_hash = ($this, $cellX, $cellZ, $salt) => {
    let $value;
    $value = Long_xor(Long_xor(Long_xor($this.$seed5, Long_mul(Long_fromInt($cellX), (341873128712n))), Long_mul(Long_fromInt($cellZ), (132897987541n))), Long_mul(Long_fromInt($salt), Long_fromInt(42317861)));
    $value = Long_mul(Long_xor($value, Long_shru($value, 33)), (-49064778989728563n));
    $value = Long_mul(Long_xor($value, Long_shru($value, 33)), (-4265267296055464877n));
    return Long_xor($value, Long_shru($value, 33));
},
ru_IslandPointNoise_unit = ($this, $value) => {
    return Long_toNumber(Long_shru($value, 11)) * 1.1102230246251565E-16;
},
ru_IslandPointNoise_cellKey = ($this, $cellX, $cellZ) => {
    return Long_or(Long_and(Long_fromInt($cellX), (4294967295n)), Long_shl(Long_fromInt($cellZ), 32));
},
ru_IslandPointNoise_floor = ($this, $value) => {
    let $integer;
    $integer = $value | 0;
    if ($value < $integer)
        $integer = $integer - 1 | 0;
    return $integer;
};
function ru_ContinentLandmarkNoise() {
    let a = this; jl_Object.call(a);
    a.$continentSeed = Long_ZERO;
    a.$selectionSeed = Long_ZERO;
    a.$continents1 = null;
    a.$minimumContinentWidth0 = 0.0;
    a.$continentWidthRange0 = 0.0;
    a.$voronoiRadius0 = 0.0;
    a.$selectionChance = 0.0;
    a.$searchCells = 0;
    a.$regions = null;
    a.$point = null;
    a.$nearestContinent = null;
}
let ru_ContinentLandmarkNoise__init_0 = ($this, $continentSeed, $selectionSeed, $continents, $minimumContinentWidth, $maximumContinentWidth, $voronoiRadius, $averagePerContinent, $searchRadius) => {
    let $averageWidth, $landFraction;
    $this.$regions = gtmh_TLongObjectHashMap__init_();
    $this.$point = $rt_createDoubleArray(2);
    $this.$nearestContinent = $rt_createDoubleArray(5);
    $this.$continentSeed = $continentSeed;
    $this.$selectionSeed = $selectionSeed;
    $this.$continents1 = $continents;
    $this.$minimumContinentWidth0 = $minimumContinentWidth;
    $this.$continentWidthRange0 = $maximumContinentWidth - $minimumContinentWidth;
    $this.$voronoiRadius0 = $voronoiRadius;
    $averageWidth = ($minimumContinentWidth + $maximumContinentWidth) * 0.5;
    $landFraction = jl_Math_max1(0.01, jl_Math_min1(1.0, $averageWidth * $averageWidth / ($voronoiRadius * $voronoiRadius)));
    $this.$selectionChance = jl_Math_min1(1.0, $averagePerContinent / ($continents.$rounds * $landFraction));
    $this.$searchCells = (jl_Math_ceil($searchRadius / $continents.$cellSize) | 0) + 1 | 0;
},
ru_ContinentLandmarkNoise__init_ = (var_0, var_1, var_2, var_3, var_4, var_5, var_6, var_7) => {
    let var_8 = new ru_ContinentLandmarkNoise();
    ru_ContinentLandmarkNoise__init_0(var_8, var_0, var_1, var_2, var_3, var_4, var_5, var_6, var_7);
    return var_8;
},
ru_ContinentLandmarkNoise_sample = ($this, $x, $z, $output) => {
    let $cellX, $cellZ, $best, $bestSquared, var$8, $candidate, $dx, $dz, $distanceSquared;
    jl_Object_monitorEnterSync($this);
    try {
        $cellX = ru_ContinentLandmarkNoise_floor($x / $this.$continents1.$cellSize);
        $cellZ = ru_ContinentLandmarkNoise_floor($z / $this.$continents1.$cellSize);
        $best = null;
        $bestSquared = Infinity;
        var$8 = (ru_ContinentLandmarkNoise_region($this, $cellX, $cellZ)).data;
        $cellX = var$8.length;
        $cellZ = 0;
        while ($cellZ < $cellX) {
            $candidate = var$8[$cellZ];
            $dx = $x - $candidate.$x1;
            $dz = $z - $candidate.$z1;
            $distanceSquared = $dx * $dx + $dz * $dz;
            if ($distanceSquared < $bestSquared) {
                $best = $candidate;
                $bestSquared = $distanceSquared;
            }
            $cellZ = $cellZ + 1 | 0;
        }
        $output = $output.data;
        $output[0] = jl_Math_sqrt($bestSquared);
        $output[1] = $best === null ? 0.0 : $best.$x1;
        $output[2] = $best === null ? 0.0 : $best.$z1;
        $output[3] = $best === null ? 0.0 : $best.$cellX1;
        $output[4] = $best === null ? 0.0 : $best.$cellZ1;
        $output[5] = $best === null ? 0.0 : $best.$round3;
    } finally {
        jl_Object_monitorExitSync($this);
    }
},
ru_ContinentLandmarkNoise_region = ($this, $cellX, $cellZ) => {
    let $key, $cached, $selected, $offsetZ, $candidateCellX, $offsetX, $candidateCellZ, $round, var$11, var$12, var$13, $width, var$15, $result;
    $key = Long_or(Long_and(Long_fromInt($cellX), (4294967295n)), Long_shl(Long_fromInt($cellZ), 32));
    $cached = gtmh_TLongObjectHashMap_get($this.$regions, $key);
    if ($cached !== null)
        return $cached;
    if (gtmh_TLongObjectHashMap_size($this.$regions) >= 4096)
        gtmh_TLongObjectHashMap_clear($this.$regions);
    $selected = ju_ArrayList__init_();
    $offsetZ =  -$this.$searchCells | 0;
    while (true) {
        $candidateCellX = $this.$searchCells;
        if ($offsetZ > $candidateCellX)
            break;
        $offsetX =  -$candidateCellX | 0;
        while ($offsetX <= $this.$searchCells) {
            $candidateCellX = $cellX + $offsetX | 0;
            $candidateCellZ = $cellZ + $offsetZ | 0;
            $round = 0;
            while ($round < $this.$continents1.$rounds) {
                if (!(ru_ContinentLandmarkNoise_unit(ru_ContinentLandmarkNoise_hash($this.$selectionSeed, $candidateCellX, $candidateCellZ, ($round * 2 | 0) + 1 | 0)) >= $this.$selectionChance)) {
                    ru_PoissonPointNoise_getCandidate($this.$continents1, $candidateCellX, $candidateCellZ, $round, $this.$point);
                    var$11 = $this.$continents1;
                    $cached = $this.$point.data;
                    ru_PoissonPointNoise_sample(var$11, $cached[0], $cached[1], $this.$nearestContinent);
                    var$12 = $this.$minimumContinentWidth0;
                    var$13 = $this.$continentSeed;
                    $cached = $this.$nearestContinent.data;
                    $width = var$12 + ru_ContinentLandmarkNoise_unit(ru_ContinentLandmarkNoise_hash(var$13, $cached[1] | 0, $cached[2] | 0, 0)) * $this.$continentWidthRange0;
                    if (!(jl_Math_min1($this.$voronoiRadius0, $width) - $this.$nearestContinent.data[0] < 0.0)) {
                        var$11 = new ru_ContinentLandmarkNoise$Candidate;
                        $cached = $this.$point.data;
                        $width = $cached[0];
                        var$15 = $cached[1];
                        var$11.$x1 = $width;
                        var$11.$z1 = var$15;
                        var$11.$cellX1 = $candidateCellX;
                        var$11.$cellZ1 = $candidateCellZ;
                        var$11.$round3 = $round;
                        ju_ArrayList_add($selected, var$11);
                    }
                }
                $round = $round + 1 | 0;
            }
            $offsetX = $offsetX + 1 | 0;
        }
        $offsetZ = $offsetZ + 1 | 0;
    }
    $cached = $rt_createArray(ru_ContinentLandmarkNoise$Candidate, $selected.$size0);
    $result = ju_AbstractCollection_toArray($selected, $cached);
    gtmh_TLongObjectHashMap_put($this.$regions, $key, $result);
    return $result;
},
ru_ContinentLandmarkNoise_candidateKey = ($seed, $cellX, $cellZ, $round) => {
    let $value;
    $value = ru_ContinentLandmarkNoise_hash($seed, $cellX, $cellZ, ($round * 2 | 0) + 2 | 0);
    if (Long_eq($value, (-9223372036854775808n)))
        $value = (-9223372036854775807n);
    return $value;
},
ru_ContinentLandmarkNoise_hash = ($seed, $cellX, $cellZ, $salt) => {
    $seed = Long_xor(Long_xor(Long_xor($seed, Long_mul(Long_fromInt($cellX), (341873128712n))), Long_mul(Long_fromInt($cellZ), (132897987541n))), Long_mul(Long_fromInt($salt), Long_fromInt(42317861)));
    $seed = Long_mul(Long_xor($seed, Long_shru($seed, 33)), (-49064778989728563n));
    $seed = Long_mul(Long_xor($seed, Long_shru($seed, 33)), (-4265267296055464877n));
    return Long_xor($seed, Long_shru($seed, 33));
},
ru_ContinentLandmarkNoise_unit = $value => {
    return Long_toNumber(Long_shru($value, 11)) * 1.1102230246251565E-16;
},
ru_ContinentLandmarkNoise_floor = $value => {
    let $integer;
    $integer = $value | 0;
    if ($value < $integer)
        $integer = $integer - 1 | 0;
    return $integer;
},
rs_RiverJunctionLandmark = $rt_classWithoutFields(),
rs_RiverJunctionLandmark_findPeak = ($manager, $chunkX, $chunkZ) => {
    let $bestX, $bestZ, $best, $step, $z, $x, $z_0, $strength, $moved, $dx, $dz;
    if (!(rw_ChunkManagerRealistic_mapRiverCandidates($manager, $chunkX, $chunkZ) & 2))
        return null;
    $bestX = $chunkX + 8 | 0;
    $bestZ = $chunkZ + 8 | 0;
    $best = (-1.0);
    $step = $chunkX + 16 | 0;
    $z = $chunkZ + 16 | 0;
    $x = $chunkX;
    while ($x < $step) {
        $z_0 = $chunkZ;
        while ($z_0 < $z) {
            $strength = rw_ChunkManagerRealistic_getRiverJunctionStrength($manager, $x, $z_0);
            if ($strength > $best) {
                $bestX = $x;
                $bestZ = $z_0;
                $best = $strength;
            }
            $z_0 = $z_0 + 2 | 0;
        }
        $x = $x + 2 | 0;
    }
    if ($best < 0.3499999940395355)
        return null;
    $step = 4;
    while ($step >= 1) {
        while (true) {
            $moved = 0;
            $z_0 =  -$step | 0;
            $dx = $z_0;
            while ($dx <= $step) {
                $dz = $z_0;
                while ($dz <= $step) {
                    $x = $bestX + $dx | 0;
                    $z = $bestZ + $dz | 0;
                    $strength = rw_ChunkManagerRealistic_getRiverJunctionStrength($manager, $x, $z);
                    if ($strength > $best) {
                        $moved = 1;
                        $best = $strength;
                        $bestX = $x;
                        $bestZ = $z;
                    }
                    $dz = $dz + $step | 0;
                }
                $dx = $dx + $step | 0;
            }
            if (!$moved)
                break;
        }
        $step = $step / 2 | 0;
    }
    if (!($best < 0.8199999928474426) && (jl_Math_floorDiv($bestX, 16) * 16 | 0) == $chunkX && (jl_Math_floorDiv($bestZ, 16) * 16 | 0) == $chunkZ)
        return $rt_createIntArrayFromData([$bestX, $bestZ]);
    return null;
},
rs_RiverJunctionLandmark_canHost = ($manager, $x, $z) => {
    let var$4, var$5;
    var$4 = (-24);
    a: {
        while (var$4 <= 24) {
            var$5 = (-24);
            while (var$5 <= 24) {
                if (rw_ChunkManagerRealistic_getBiomeDataAt($manager, $x + var$4 | 0, $z + var$5 | 0) instanceof rbrl_RealisticBiomeMountainChain) {
                    var$4 = 1;
                    break a;
                }
                var$5 = var$5 + 12 | 0;
            }
            var$4 = var$4 + 12 | 0;
        }
        var$4 = 0;
    }
    return var$4 && Long_eq(rw_ChunkManagerRealistic_getLavaCaveCoordinates($manager, $x, $z), (-9223372036854775808n)) ? 1 : 0;
},
rs_RiverJunctionLandmark_pickCenterpiece = ($seed, $centerX, $centerZ) => {
    let var$4, $choice, var$6, var$7, var$8;
    var$4 = Long_fromInt($centerX);
    $choice = Long_shl(var$4, 32);
    var$6 = Long_fromInt($centerZ);
    $seed = Long_xor(Long_xor($seed, Long_xor($choice, Long_and(var$6, (4294967295n)))), (-7723592293110705685n));
    $seed = Long_mul(Long_xor($seed, Long_shru($seed, 30)), (-4658895280553007687n));
    $seed = Long_mul(Long_xor($seed, Long_shru($seed, 27)), (-7723592293110705685n));
    $choice = Long_xor($seed, Long_shru($seed, 31));
    if (Long_ne(Long_and($choice, Long_fromInt(1)), Long_ZERO)) {
        rs_RiverJunctionLandmark$Centerpiece_$callClinit();
        return rs_RiverJunctionLandmark$Centerpiece_NONE;
    }
    rc_LandmarkDecorationsConfig_$callClinit();
    var$7 = rc_LandmarkDecorationsConfig_twilightForestPortalChance;
    if (var$7 <= 0.0)
        $centerX = 0;
    else {
        $seed = Long_fromInt(rc_LandmarkDecorationsConfig_twilightForestPortalMinimumSpawnDistance);
        $centerX = Long_lt(Long_add(Long_mul(var$4, var$4), Long_mul(var$6, var$6)), Long_mul($seed, $seed)) ? 0 : Long_ge(Long_and(Long_shru($choice, 1), Long_fromInt(16777215)), Long_fromNumber(Math.fround(var$7 * 1.6777216E7))) ? 0 : 1;
    }
    if (!$centerX) {
        rs_RiverJunctionLandmark$Centerpiece_$callClinit();
        return rs_RiverJunctionLandmark$Centerpiece_PUZZLE;
    }
    if (!(Long_ge(Long_and(Long_shru($choice, 40), Long_fromInt(16777215)), Long_fromNumber(Math.fround(rc_LandmarkDecorationsConfig_twilightForestPortalUnlitChance * 1.6777216E7))) ? 0 : 1)) {
        rs_RiverJunctionLandmark$Centerpiece_$callClinit();
        var$8 = rs_RiverJunctionLandmark$Centerpiece_LIT_PORTAL;
    } else {
        rs_RiverJunctionLandmark$Centerpiece_$callClinit();
        var$8 = rs_RiverJunctionLandmark$Centerpiece_UNLIT_PORTAL;
    }
    return var$8;
};
function jl_Byte() {
    jl_Number.call(this);
    this.$value2 = 0;
}
let jl_Byte_TYPE = null,
jl_Byte_byteCache = null,
jl_Byte_$callClinit = () => {
    jl_Byte_$callClinit = $rt_eraseClinit(jl_Byte);
    jl_Byte__clinit_();
},
jl_Byte_valueOf = $i => {
    jl_Byte_$callClinit();
    return jl_Byte_byteCache.data[$i + 128 | 0];
},
jl_Byte_equals = ($this, $other) => {
    return $other instanceof jl_Byte && $other.$value2 == $this.$value2 ? 1 : 0;
},
jl_Byte__clinit_ = () => {
    let var$1, var$2, var$3, var$4, var$5;
    jl_Byte_TYPE = $rt_cls($rt_bytecls);
    jl_Byte_$callClinit();
    var$1 = $rt_createArray(jl_Byte, 256);
    var$2 = var$1.data;
    var$3 = 0;
    var$4 = var$2.length;
    while (var$3 < var$4) {
        var$5 = new jl_Byte;
        var$5.$value2 = (var$3 - 128 | 0) << 24 >> 24;
        var$2[var$3] = var$5;
        var$3 = var$3 + 1 | 0;
    }
    jl_Byte_byteCache = var$1;
},
jl_IllegalArgumentException = $rt_classWithoutFields(jl_RuntimeException),
jl_IllegalArgumentException__init_0 = ($this, $message) => {
    jl_RuntimeException__init_($this, $message);
},
jl_IllegalArgumentException__init_ = var_0 => {
    let var_1 = new jl_IllegalArgumentException();
    jl_IllegalArgumentException__init_0(var_1, var_0);
    return var_1;
},
otj_JSObject = $rt_classWithoutFields(0),
otjc_JSNumber = $rt_classWithoutFields();
function aw_Rwg2Exports$DungeonPoint() {
    let a = this; jl_Object.call(a);
    a.$cx = 0;
    a.$cz = 0;
    a.$reach = null;
    a.$landmarks = null;
    a.$blocks = null;
    a.$metadata = null;
}
let aw_Rwg2Exports$DungeonPoint_materialOrUnknown$js_body$_1 = var$1 => {
    return var$1 < 0 ? undefined : var$1;
},
aw_Rwg2Exports$DungeonPoint_sample$exported$0 = (var$1, var$2, var$3, var$4) => {
    let var$5, var$6, var$7, var$8, var$9, var$10;
    var$5 = var$2;
    var$6 = var$3;
    var$7 = var$4;
    var$1 = var$1;
    var$8 = ((var$5 & 15) * 16 | 0) + (var$7 & 15) | 0;
    if (!(var$1.$reach.$bits.data[(var$8 * 8 | 0) + (var$6 >> 5) | 0] & 1 << (var$6 & 31)) ? 0 : 1)
        var$5 = (-1);
    else {
        var$9 = var$1.$landmarks.data;
        if (var$9[var$8] < 0)
            var$9[var$8] = (Long_eq(rw_ChunkManagerRealistic_getVolcanoCoordinates(aw_Rwg2Exports_access$300(), var$5, var$7), (-9223372036854775808n)) && Long_eq(rw_ChunkManagerRealistic_getLavaCaveCoordinates(aw_Rwg2Exports_access$300(), var$5, var$7), (-9223372036854775808n)) ? 0 : 1) << 24 >> 24;
        if (var$1.$landmarks.data[var$8])
            var$5 = (-1);
        else {
            if (var$1.$blocks === null) {
                var$7 = var$1.$cx;
                var$10 = var$1.$cz;
                aw_Rwg2Exports_$callClinit();
                aw_Rwg2Exports_replay(var$7, var$10, 1);
                var$1.$blocks = (aw_Rwg2Exports_access$100()).$chunkBlocks.$clone0();
                var$1.$metadata = (aw_Rwg2Exports_access$100()).$chunkMetadata.$clone0();
            }
            var$1 = var$1.$blocks.data[(var$8 * 256 | 0) + var$6 | 0];
            aw_Rwg2Exports_$callClinit();
            var$5 = aw_Rwg2Exports_dungeonMaterial(var$1);
        }
    }
    return aw_Rwg2Exports$DungeonPoint_materialOrUnknown$js_body$_1(var$5);
},
aw_Rwg2Exports$DungeonPoint_complete$exported$1 = var$1 => {
    let var$2, var$3, var$4, var$5, $$je;
    var$1 = var$1;
    if (var$1.$blocks === null)
        var$2 = aw_Rwg2Exports_mask(var$1.$cx, var$1.$cz);
    else {
        var$3 = (aw_Rwg2Exports_access$100()).$chunkBlocks;
        var$4 = (aw_Rwg2Exports_access$100()).$chunkMetadata;
        (aw_Rwg2Exports_access$100()).$chunkBlocks = var$1.$blocks;
        (aw_Rwg2Exports_access$100()).$chunkMetadata = var$1.$metadata;
        a: {
            try {
                aw_Rwg2Exports_access$600(var$1.$cx, var$1.$cz);
                var$2 = aw_Rwg2Exports_access$700();
                break a;
            } catch ($$e) {
                $$je = $rt_wrapException($$e);
                var$5 = $$je;

            }
            (aw_Rwg2Exports_access$100()).$chunkBlocks = var$3;
            (aw_Rwg2Exports_access$100()).$chunkMetadata = var$4;
            var$1.$blocks = null;
            var$1.$metadata = null;
            $rt_throw(var$5);
        }
        (aw_Rwg2Exports_access$100()).$chunkBlocks = var$3;
        (aw_Rwg2Exports_access$100()).$chunkMetadata = var$4;
        var$1.$blocks = null;
        var$1.$metadata = null;
    }
    return otji_JS_wrap0(var$2);
};
function rbro_RealisticBiomeOcean() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$shallow = 0;
    a.$decorateBaseBiome = 0;
    a.$variantName = null;
}
let rbro_RealisticBiomeOcean__init_0 = ($this, $biome, $shallow, $decorateBaseBiome, $variantName) => {
    rbr_RealisticBiomeBase__init_0($this, 0, $biome);
    $this.$shallow = $shallow;
    $this.$decorateBaseBiome = $decorateBaseBiome;
    $this.$variantName = $variantName;
},
rbro_RealisticBiomeOcean__init_ = (var_0, var_1, var_2, var_3) => {
    let var_4 = new rbro_RealisticBiomeOcean();
    rbro_RealisticBiomeOcean__init_0(var_4, var_0, var_1, var_2, var_3);
    return var_4;
},
rbro_RealisticBiomeOcean_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    let $height, var$9;
    $height = !$this.$shallow ? 34.0 : 52.0;
    $border = $x;
    var$9 = Math.fround(Math.fround($border) / 220.0);
    $river = $y;
    $ocean = Math.fround(Math.fround($river) / 220.0);
    $cell = $perlin;
    return Math.fround(Math.fround($height + Math.fround(ru_PerlinNoise_noise2($cell, var$9, $ocean) * 4.0)) + Math.fround(ru_PerlinNoise_noise2($cell, Math.fround(Math.fround($border) / 55.0), Math.fround(Math.fround($river) / 55.0)) * 1.5));
},
rbro_RealisticBiomeOcean_rNoise0 = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river, $continent) => {
    return rbro_RealisticBiomeOcean_rNoise($this, $perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbro_RealisticBiomeOcean_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    let $surface, $column, $level, $block;
    if (!$this.$shallow) {
        nmi_Blocks_$callClinit();
        $surface = nmi_Blocks_gravel;
    } else {
        nmi_Blocks_$callClinit();
        $surface = nmi_Blocks_sand;
    }
    $column = (($y * 16 | 0) + $x | 0) * 256 | 0;
    $level = 255;
    while ($level >= 0) {
        $base = $blocks.data;
        $j = $column + $level | 0;
        $block = $base[$j];
        nmi_Blocks_$callClinit();
        if (!($block !== nmi_Blocks_air && $block !== nmi_Blocks_water))
            $depth = (-1);
        else if ($block === nmi_Blocks_stone) {
            $depth = $depth + 1 | 0;
            if ($depth < 6) {
                $noise = $metadata.data;
                $base[$j] = $surface;
                $noise[$j] = 0;
            }
        }
        $level = $level + (-1) | 0;
    }
},
ju_Collections = $rt_classWithoutFields(),
ju_Collections_EMPTY_SET = null,
ju_Collections_EMPTY_MAP = null,
ju_Collections_EMPTY_LIST = null,
ju_Collections_EMPTY_ITERATOR = null,
ju_Collections_EMPTY_LIST_ITERATOR = null,
ju_Collections_reverseOrder = null,
ju_Collections_$callClinit = () => {
    ju_Collections_$callClinit = $rt_eraseClinit(ju_Collections);
    ju_Collections__clinit_();
},
ju_Collections__clinit_ = () => {
    ju_Collections_EMPTY_SET = new ju_Collections$1;
    ju_Collections_EMPTY_MAP = new ju_Collections$2;
    ju_Collections_EMPTY_LIST = new ju_Collections$3;
    ju_Collections_EMPTY_ITERATOR = new ju_Collections$4;
    ju_Collections_EMPTY_LIST_ITERATOR = new ju_Collections$5;
    ju_Collections_reverseOrder = new ju_Collections$_clinit_$lambda$_59_0;
},
aw_FloatPrecision = $rt_classWithoutFields();
function aw_JavaRandom() {
    jl_Object.call(this);
    this.$state = Long_ZERO;
}
let aw_JavaRandom__init_0 = $this => {
    aw_JavaRandom__init_1($this, Long_ZERO);
},
aw_JavaRandom__init_2 = () => {
    let var_0 = new aw_JavaRandom();
    aw_JavaRandom__init_0(var_0);
    return var_0;
},
aw_JavaRandom__init_1 = ($this, $seed) => {
    $this.$setSeed($seed);
},
aw_JavaRandom__init_ = var_0 => {
    let var_1 = new aw_JavaRandom();
    aw_JavaRandom__init_1(var_1, var_0);
    return var_1;
},
aw_JavaRandom_setSeed = ($this, $seed) => {
    $this.$state = Long_and(Long_xor($seed, (25214903917n)), (281474976710655n));
},
aw_JavaRandom_next = ($this, $bits) => {
    let var$2;
    var$2 = Long_and(Long_add(Long_mul($this.$state, (25214903917n)), Long_fromInt(11)), (281474976710655n));
    $this.$state = var$2;
    return Long_lo(Long_shru(var$2, 48 - $bits | 0));
},
aw_JavaRandom_nextInt = ($this, $bound) => {
    let var$2, $bits, $value;
    if ($bound <= 0) {
        var$2 = new jl_IllegalArgumentException;
        jl_RuntimeException__init_(var$2, $rt_s(137));
        $rt_throw(var$2);
    }
    if (($bound & ( -$bound | 0)) == $bound)
        return Long_lo(Long_shr(Long_mul(Long_fromInt($bound), Long_fromInt($this.$next0(31))), 31));
    while (true) {
        $bits = $this.$next0(31);
        $value = $bits % $bound | 0;
        if ((($bits - $value | 0) + ($bound - 1 | 0) | 0) < 0)
            continue;
        else
            break;
    }
    return $value;
},
aw_JavaRandom_nextLong = $this => {
    return Long_add(Long_shl(Long_fromInt($this.$next0(32)), 32), Long_fromInt($this.$next0(32)));
},
aw_JavaRandom_nextFloat = $this => {
    return Math.fround(Math.fround(cmhu_StdLCG_next($this, 24)) / 1.6777216E7);
},
aw_JavaRandom_nextDouble = $this => {
    return Long_toNumber(Long_add(Long_shl(Long_fromInt(aw_JavaRandom_next($this, 26)), 27), Long_fromInt(aw_JavaRandom_next($this, 27)))) / 9.007199254740992E15;
};
function cmhu_StdLCG() {
    aw_JavaRandom.call(this);
    this.$seed0 = Long_ZERO;
}
let cmhu_StdLCG__init_0 = $this => {
    aw_JavaRandom__init_0($this);
    $this.$seed0 = Long_and(aw_JavaRandom_nextLong(aw_JavaRandom__init_2()), (281474976710655n));
},
cmhu_StdLCG__init_ = () => {
    let var_0 = new cmhu_StdLCG();
    cmhu_StdLCG__init_0(var_0);
    return var_0;
},
cmhu_StdLCG_next = ($this, $bits) => {
    let var$2;
    var$2 = Long_and(Long_add(Long_mul($this.$seed0, (25214903917n)), Long_fromInt(11)), (281474976710655n));
    $this.$seed0 = var$2;
    return Long_lo(Long_shru(var$2, 48 - $bits | 0));
},
cmhu_StdLCG_setSeed = ($this, $seed) => {
    $this.$seed0 = $seed;
},
ra_RWGBiomes = $rt_classWithoutFields(),
ra_RWGBiomes_baseRiverIce = null,
ra_RWGBiomes_baseRiverCold = null,
ra_RWGBiomes_baseRiverTemperate = null,
ra_RWGBiomes_baseRiverHot = null,
ra_RWGBiomes_baseRiverWet = null,
ra_RWGBiomes_baseRiverOasis = null,
ra_RWGBiomes_baseOceanIce = null,
ra_RWGBiomes_baseOceanCold = null,
ra_RWGBiomes_baseOceanTemperate = null,
ra_RWGBiomes_baseOceanHot = null,
ra_RWGBiomes_baseOceanWet = null,
ra_RWGBiomes_baseOceanOasis = null,
ra_RWGBiomes_baseSnowDesert = null,
ra_RWGBiomes_baseSnowForest = null,
ra_RWGBiomes_baseColdPlains = null,
ra_RWGBiomes_baseColdForest = null,
ra_RWGBiomes_baseHotPlains = null,
ra_RWGBiomes_baseHotForest = null,
ra_RWGBiomes_baseHotDesert = null,
ra_RWGBiomes_basePlains = null,
ra_RWGBiomes_baseTropicalIsland = null,
ra_RWGBiomes_baseRedwood = null,
ra_RWGBiomes_baseJungle = null,
ra_RWGBiomes_baseOasis = null,
ra_RWGBiomes_baseTemperateForest = null,
ra_RWGBiomes_baseJungleMesa = null,
ra_RWGBiomes_baseHighRainforest = null,
ra_RWGBiomes_baseJungleHills = null,
ra_RWGBiomes_baseJungleCanyon = null,
ra_RWGBiomes_baseRedwoodJungle = null;
function rbrl_RealisticBiomeTest() {
    rbr_RealisticBiomeBase.call(this);
    this.$surface8 = null;
}
let rbrl_RealisticBiomeTest_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return 70.0;
},
rbrl_RealisticBiomeTest_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    rs_SurfaceMountainSnow_paintTerrain($this.$surface8, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
};
function rbrl_RealisticBiomeTestRiver() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$celltest = null;
    a.$terrain38 = null;
    a.$surface40 = null;
}
let rbrl_RealisticBiomeTestRiver_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return 64.0999984741211;
},
rbro_RealisticBiomeOceanTest = $rt_classWithoutFields(rbr_RealisticBiomeBase),
rbro_RealisticBiomeOceanTest_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    let var$8, var$9;
    $river = $x;
    var$8 = Math.fround(Math.fround($river) / 220.0);
    var$9 = $y;
    $border = Math.fround(Math.fround(var$9) / 220.0);
    $cell = $perlin;
    return Math.fround(Math.fround(45.0 + Math.fround(ru_PerlinNoise_noise2($cell, var$8, $border) * 4.0)) + Math.fround(ru_PerlinNoise_noise2($cell, Math.fround(Math.fround($river) / 55.0), Math.fround(Math.fround(var$9) / 55.0)) * 1.5));
},
rbro_RealisticBiomeOceanTest_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    let $k, $b;
    $k = 255;
    $j = (($y * 16 | 0) + $x | 0) * 256 | 0;
    while ($k > (-1)) {
        $metadata = $blocks.data;
        $i = $j + $k | 0;
        $b = $metadata[$i];
        nmi_Blocks_$callClinit();
        if ($b === nmi_Blocks_air)
            $depth = (-1);
        else if ($b === nmi_Blocks_stone) {
            $depth = $depth + 1 | 0;
            if ($depth) {
                if ($depth < 6)
                    $metadata[$i] = nmi_Blocks_sand;
            } else if ($k >= 62)
                $metadata[$i] = nmi_Blocks_sand;
            else
                $metadata[$i] = nmi_Blocks_sand;
        }
        $k = $k + (-1) | 0;
    }
},
rbrc_RealisticBiomeCoastTest = $rt_classWithoutFields(rbr_RealisticBiomeBase),
rbrc_RealisticBiomeCoastTest_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    let var$8, $start, var$10, var$11, $c, $st;
    $river = $river > 0.5 ? 1.0 : Math.fround($river * 2.0);
    var$8 = $x;
    $start = Math.fround(Math.fround(var$8) / 90.0);
    var$10 = $y;
    $border = Math.fround(Math.fround(var$10) / 90.0);
    $cell = $perlin;
    $start = Math.fround(Math.fround(Math.fround(ru_PerlinNoise_noise2($cell, $start, $border) * 1.0) + Math.fround(ru_PerlinNoise_noise2($cell, Math.fround(Math.fround(var$8) / 40.0), Math.fround(Math.fround(var$10) / 40.0)) * 0.15000000596046448)) + Math.fround(ru_PerlinNoise_noise2($cell, Math.fround(Math.fround(var$8) / 9.0), Math.fround(Math.fround(var$10) / 9.0)) * 0.07000000029802322));
    var$11 = !($ocean < 1.0) ? 10.0 : Math.fround($ocean * 10.0);
    $c = 0.0;
    $st = $ocean + $start;
    if (Math.fround($st) > 1.0)
        $c = Math.fround((Math.fround($st) > 1.2000000476837158 ? 0.20000000298023224 : Math.fround(Math.fround($st) - 1.0)) * Math.fround(100.0 + Math.fround(ru_PerlinNoise_noise2($cell, Math.fround(Math.fround(var$8) / 50.0), Math.fround(Math.fround(var$10) / 50.0)) * 55.0)));
    if ($ocean < 1.2000000476837158) {
        Math.fround(Math.fround(1.2000000476837158 - $ocean) * 20.0);
        var$11 = Math.fround(Math.fround(var$11 + ru_PerlinNoise_noise2($cell, Math.fround(Math.fround(var$8) / 12.0), Math.fround(Math.fround(var$10) / 12.0))) + Math.fround(ru_PerlinNoise_noise2($cell, Math.fround(Math.fround(var$8) / 20.0), Math.fround(Math.fround(var$10) / 20.0)) * 2.0));
    }
    return Math.fround(Math.fround(55.0 + var$11) + Math.fround($c * $river));
},
rbrc_RealisticBiomeCoastTest_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    let $cliff, $k, $b;
    $cliff = !(ru_CliffCalculator_calc($x, $y, $noise) > 1.399999976158142) ? 0 : 1;
    $k = 255;
    $j = (($y * 16 | 0) + $x | 0) * 256 | 0;
    while ($k > (-1)) {
        $metadata = $blocks.data;
        $i = $j + $k | 0;
        $b = $metadata[$i];
        nmi_Blocks_$callClinit();
        if ($b === nmi_Blocks_air)
            $depth = (-1);
        else {
            $world = nmi_Blocks_stone;
            if ($b === $world) {
                $depth = $depth + 1 | 0;
                if ($cliff) {
                    if ($depth > (-1) && $depth < 2)
                        $metadata[$i] = aw_JavaRandom_nextInt($rand, 3) ? nmi_Blocks_stone : nmi_Blocks_cobblestone;
                    else if ($depth < 10)
                        $metadata[$i] = $world;
                } else if ($depth < 7 && $k < 65)
                    $metadata[$i] = nmi_Blocks_sand;
                else if (!$depth)
                    $metadata[$i] = nmi_Blocks_grass;
                else if ($depth < 4)
                    $metadata[$i] = nmi_Blocks_dirt;
            }
        }
        $k = $k + (-1) | 0;
    }
};
function rbrl_RealisticBiomePolar() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$terrain37 = null;
    a.$surface27 = null;
}
let rbrl_RealisticBiomePolar_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    let var$8, var$9;
    $border = $x;
    var$8 = Math.fround(Math.fround($border) / 160.0);
    var$9 = $y;
    $ocean = Math.fround(Math.fround(var$9) / 160.0);
    $cell = $perlin;
    $river = Math.fround(Math.fround(Math.fround(ru_PerlinNoise_noise2($cell, var$8, $ocean) + 0.3799999952316284) * 35.0) * $river);
    if ($river < 0.20000000298023224)
        $river = 0.20000000298023224;
    $border = Math.fround(Math.fround(ru_PerlinNoise_noise2($cell, Math.fround(Math.fround($border) / 60.0), Math.fround(Math.fround(var$9) / 60.0)) * $river) * 2.0);
    if ($border > 0.0)
        $border = Math.fround( -$border);
    $border = Math.fround($border + $river);
    return Math.fround(70.0 + Math.fround(Math.fround($border * Math.fround($border / 50.0)) + $river));
},
rbrl_RealisticBiomePolar_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    rs_SurfacePolar_paintTerrain($this.$surface27, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
};
function rbrl_RealisticBiomeSnowHills() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$terrain12 = null;
    a.$surface20 = null;
}
let rbrl_RealisticBiomeSnowHills_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return rt_TerrainMountainSpikes_generateNoise($this.$terrain12, $perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbrl_RealisticBiomeSnowHills_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    rs_SurfaceMountainSnow_paintTerrain($this.$surface20, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
};
function rbrl_RealisticBiomeSnowRivers() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$terrain23 = null;
    a.$surface14 = null;
}
let rbrl_RealisticBiomeSnowRivers_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return rt_TerrainMountainRiver_generateNoise($this.$terrain23, $perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbrl_RealisticBiomeSnowRivers_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    rs_SurfaceMountainSnow_paintTerrain($this.$surface14, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
};
function rbrl_RealisticBiomeSnowLakes() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$terrain0 = null;
    a.$surface16 = null;
}
let rbrl_RealisticBiomeSnowLakes_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return rt_TerrainFlatLakes_generateNoise($this.$terrain0, $perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbrl_RealisticBiomeSnowLakes_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    rs_SurfaceMountainSnow_paintTerrain($this.$surface16, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
};
function rbrl_RealisticBiomeRedwoodSnow() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$terrain13 = null;
    a.$surface3 = null;
}
let rbrl_RealisticBiomeRedwoodSnow_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return rt_TerrainHilly_generateNoise($this.$terrain13, $perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbrl_RealisticBiomeRedwoodSnow_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    rs_SurfaceMountainSnow_paintTerrain($this.$surface3, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
};
function rbrl_RealisticBiomeTundraHills() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$terrain1 = null;
    a.$surface31 = null;
}
let rbrl_RealisticBiomeTundraHills__init_0 = $this => {
    let var$1;
    var$1 = ra_RWGBiomes_baseColdPlains;
    rbr_RealisticBiomeBase_$callClinit();
    rbr_RealisticBiomeBase__init_($this, 0, var$1, rbr_RealisticBiomeBase_coastDunes, ra_RWGBiomes_baseRiverCold);
    $this.$terrain1 = new rt_TerrainMountain;
    var$1 = new rs_SurfaceTundra;
    nmi_Blocks_$callClinit();
    rs_SurfaceBase__init_(var$1, nmi_Blocks_grass, nmi_Blocks_dirt);
    $this.$surface31 = var$1;
},
rbrl_RealisticBiomeTundraHills__init_ = () => {
    let var_0 = new rbrl_RealisticBiomeTundraHills();
    rbrl_RealisticBiomeTundraHills__init_0(var_0);
    return var_0;
},
rbrl_RealisticBiomeTundraHills_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return rt_TerrainMountain_generateNoise($this.$terrain1, $perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbrl_RealisticBiomeTundraHills_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    rs_SurfaceTundra_paintTerrain($this.$surface31, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
};
function rbrl_RealisticBiomeTundraPlains() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$terrain34 = null;
    a.$surface36 = null;
}
let rbrl_RealisticBiomeTundraPlains__init_ = $this => {
    let var$1;
    var$1 = ra_RWGBiomes_baseColdPlains;
    rbr_RealisticBiomeBase_$callClinit();
    rbr_RealisticBiomeBase__init_($this, 0, var$1, rbr_RealisticBiomeBase_coastDunes, ra_RWGBiomes_baseRiverCold);
    $this.$terrain34 = new rt_TerrainFlatLakes;
    var$1 = new rs_SurfaceTundra;
    nmi_Blocks_$callClinit();
    rs_SurfaceBase__init_(var$1, nmi_Blocks_grass, nmi_Blocks_dirt);
    $this.$surface36 = var$1;
},
rbrl_RealisticBiomeTundraPlains__init_0 = () => {
    let var_0 = new rbrl_RealisticBiomeTundraPlains();
    rbrl_RealisticBiomeTundraPlains__init_(var_0);
    return var_0;
},
rbrl_RealisticBiomeTundraPlains_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return rt_TerrainFlatLakes_generateNoise($this.$terrain34, $perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbrl_RealisticBiomeTundraPlains_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    rs_SurfaceTundra_paintTerrain($this.$surface36, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
};
function rbrl_RealisticBiomeTaigaHills() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$terrain27 = null;
    a.$surface22 = null;
}
let rbrl_RealisticBiomeTaigaHills__init_ = $this => {
    let var$1, var$2;
    var$1 = ra_RWGBiomes_baseColdForest;
    rbr_RealisticBiomeBase_$callClinit();
    rbr_RealisticBiomeBase__init_($this, 0, var$1, rbr_RealisticBiomeBase_coastDunes, ra_RWGBiomes_baseRiverCold);
    $this.$terrain27 = new rt_TerrainMountainRiver;
    var$2 = new rs_SurfaceMountainSnow;
    nmi_Blocks_$callClinit();
    rs_SurfaceMountainSnow__init_0(var$2, nmi_Blocks_grass, nmi_Blocks_dirt, 1, nmi_Blocks_sand, 0.20000000298023224);
    $this.$surface22 = var$2;
},
rbrl_RealisticBiomeTaigaHills__init_0 = () => {
    let var_0 = new rbrl_RealisticBiomeTaigaHills();
    rbrl_RealisticBiomeTaigaHills__init_(var_0);
    return var_0;
},
rbrl_RealisticBiomeTaigaHills_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return rt_TerrainMountainRiver_generateNoise($this.$terrain27, $perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbrl_RealisticBiomeTaigaHills_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    rs_SurfaceMountainSnow_paintTerrain($this.$surface22, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
};
function rbrl_RealisticBiomeTaigaPlains() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$terrain26 = null;
    a.$surface6 = null;
}
let rbrl_RealisticBiomeTaigaPlains__init_0 = $this => {
    let var$1;
    var$1 = ra_RWGBiomes_baseColdForest;
    rbr_RealisticBiomeBase_$callClinit();
    rbr_RealisticBiomeBase__init_($this, 0, var$1, rbr_RealisticBiomeBase_coastDunes, ra_RWGBiomes_baseRiverCold);
    $this.$terrain26 = new rt_TerrainFlatLakes;
    var$1 = new rs_SurfaceTundra;
    nmi_Blocks_$callClinit();
    rs_SurfaceBase__init_(var$1, nmi_Blocks_grass, nmi_Blocks_dirt);
    $this.$surface6 = var$1;
},
rbrl_RealisticBiomeTaigaPlains__init_ = () => {
    let var_0 = new rbrl_RealisticBiomeTaigaPlains();
    rbrl_RealisticBiomeTaigaPlains__init_0(var_0);
    return var_0;
},
rbrl_RealisticBiomeTaigaPlains_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return rt_TerrainFlatLakes_generateNoise($this.$terrain26, $perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbrl_RealisticBiomeTaigaPlains_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    rs_SurfaceTundra_paintTerrain($this.$surface6, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
};
function rbrl_RealisticBiomeRedwood() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$terrain14 = null;
    a.$surface10 = null;
}
let rbrl_RealisticBiomeRedwood__init_0 = $this => {
    let var$1, var$2;
    var$1 = ra_RWGBiomes_baseColdForest;
    rbr_RealisticBiomeBase_$callClinit();
    rbr_RealisticBiomeBase__init_($this, 0, var$1, rbr_RealisticBiomeBase_coastDunes, ra_RWGBiomes_baseRiverCold);
    $this.$terrain14 = rt_TerrainHilly__init_(230.0, 120.0, 90.0);
    var$2 = new rs_SurfaceMountainStone;
    nmi_Blocks_$callClinit();
    rs_SurfaceMountainStone__init_(var$2, nmi_Blocks_grass, nmi_Blocks_dirt, 1, nmi_Blocks_sand, 0.20000000298023224);
    $this.$surface10 = var$2;
},
rbrl_RealisticBiomeRedwood__init_ = () => {
    let var_0 = new rbrl_RealisticBiomeRedwood();
    rbrl_RealisticBiomeRedwood__init_0(var_0);
    return var_0;
},
rbrl_RealisticBiomeRedwood_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return rt_TerrainHilly_generateNoise($this.$terrain14, $perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbrl_RealisticBiomeRedwood_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    rs_SurfaceMountainStone_paintTerrain($this.$surface10, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
};
function rbrf_RealisticBiomeDarkRedwood() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$terrain35 = null;
    a.$surface35 = null;
}
let rbrf_RealisticBiomeDarkRedwood__init_0 = $this => {
    let var$1, var$2, var$3;
    var$1 = ra_RWGBiomes_baseColdForest;
    rbr_RealisticBiomeBase_$callClinit();
    rbr_RealisticBiomeBase__init_($this, 0, var$1, rbr_RealisticBiomeBase_coastDunes, ra_RWGBiomes_baseRiverTemperate);
    $this.$terrain35 = rt_TerrainHilly__init_(230.0, 120.0, 0.0);
    var$2 = new rs_SurfaceMountainStoneMix1;
    nmi_Blocks_$callClinit();
    var$3 = nmi_Blocks_dirt;
    rs_SurfaceMountainStoneMix1__init_(var$2, var$3, var$3, 0, null, 0.0, 1.5, 60.0, 65.0, 1.5, nmi_Blocks_stone, 0.15000000596046448);
    $this.$surface35 = var$2;
    var$2.$topByte = 2;
},
rbrf_RealisticBiomeDarkRedwood__init_ = () => {
    let var_0 = new rbrf_RealisticBiomeDarkRedwood();
    rbrf_RealisticBiomeDarkRedwood__init_0(var_0);
    return var_0;
},
rbrf_RealisticBiomeDarkRedwood_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return rt_TerrainHilly_generateNoise($this.$terrain35, $perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbrf_RealisticBiomeDarkRedwood_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    rs_SurfaceMountainStoneMix1_paintTerrain($this.$surface35, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
};
function rbrf_RealisticBiomeDarkRedwoodPlains() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$terrain15 = null;
    a.$surface2 = null;
}
let rbrf_RealisticBiomeDarkRedwoodPlains__init_0 = $this => {
    let var$1, var$2;
    var$1 = ra_RWGBiomes_baseColdForest;
    rbr_RealisticBiomeBase_$callClinit();
    rbr_RealisticBiomeBase__init_($this, 0, var$1, rbr_RealisticBiomeBase_coastDunes, ra_RWGBiomes_baseRiverTemperate);
    $this.$terrain15 = new rt_TerrainGrasslandFlats;
    var$2 = new rs_SurfaceMountainStoneMix1;
    nmi_Blocks_$callClinit();
    rs_SurfaceMountainStoneMix1__init_(var$2, nmi_Blocks_grass, nmi_Blocks_dirt, 0, null, 0.0, 1.5, 60.0, 65.0, 1.5, nmi_Blocks_stone, 0.15000000596046448);
    $this.$surface2 = var$2;
},
rbrf_RealisticBiomeDarkRedwoodPlains__init_ = () => {
    let var_0 = new rbrf_RealisticBiomeDarkRedwoodPlains();
    rbrf_RealisticBiomeDarkRedwoodPlains__init_0(var_0);
    return var_0;
},
rbrf_RealisticBiomeDarkRedwoodPlains_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return rt_TerrainGrasslandFlats_generateNoise($this.$terrain15, $perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbrf_RealisticBiomeDarkRedwoodPlains_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    rs_SurfaceMountainStoneMix1_paintTerrain($this.$surface2, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
};
function rbrf_RealisticBiomeWoodHills() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$terrain2 = null;
    a.$surface30 = null;
}
let rbrf_RealisticBiomeWoodHills__init_ = $this => {
    let var$1, var$2;
    var$1 = ra_RWGBiomes_baseTemperateForest;
    rbr_RealisticBiomeBase_$callClinit();
    rbr_RealisticBiomeBase__init_($this, 0, var$1, rbr_RealisticBiomeBase_coastDunes, ra_RWGBiomes_baseRiverTemperate);
    $this.$terrain2 = rt_TerrainHilly__init_(230.0, 120.0, 0.0);
    var$2 = new rs_SurfaceMountainStone;
    nmi_Blocks_$callClinit();
    rs_SurfaceMountainStone__init_0(var$2, nmi_Blocks_grass, nmi_Blocks_dirt, 0, null, 0.0, 1.5, 60.0, 65.0, 1.5);
    $this.$surface30 = var$2;
},
rbrf_RealisticBiomeWoodHills__init_0 = () => {
    let var_0 = new rbrf_RealisticBiomeWoodHills();
    rbrf_RealisticBiomeWoodHills__init_(var_0);
    return var_0;
},
rbrf_RealisticBiomeWoodHills_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return rt_TerrainHilly_generateNoise($this.$terrain2, $perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbrf_RealisticBiomeWoodHills_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    rs_SurfaceMountainStone_paintTerrain($this.$surface30, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
};
function rbrf_RealisticBiomeWoodMountains() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$terrain24 = null;
    a.$surface12 = null;
}
let rbrf_RealisticBiomeWoodMountains__init_0 = $this => {
    let var$1, var$2;
    var$1 = ra_RWGBiomes_baseTemperateForest;
    rbr_RealisticBiomeBase_$callClinit();
    rbr_RealisticBiomeBase__init_($this, 0, var$1, rbr_RealisticBiomeBase_coastDunes, ra_RWGBiomes_baseRiverTemperate);
    $this.$terrain24 = new rt_TerrainMountainRiver;
    var$2 = new rs_SurfaceMountainSnow;
    nmi_Blocks_$callClinit();
    rs_SurfaceMountainSnow__init_0(var$2, nmi_Blocks_grass, nmi_Blocks_dirt, 1, nmi_Blocks_sand, 0.20000000298023224);
    $this.$surface12 = var$2;
},
rbrf_RealisticBiomeWoodMountains__init_ = () => {
    let var_0 = new rbrf_RealisticBiomeWoodMountains();
    rbrf_RealisticBiomeWoodMountains__init_0(var_0);
    return var_0;
},
rbrf_RealisticBiomeWoodMountains_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return rt_TerrainMountainRiver_generateNoise($this.$terrain24, $perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbrf_RealisticBiomeWoodMountains_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    rs_SurfaceMountainSnow_paintTerrain($this.$surface12, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
};
function rbrs_RealisticBiomeDuneValleyForest() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$terrain4 = null;
    a.$surface29 = null;
}
let rbrs_RealisticBiomeDuneValleyForest__init_ = $this => {
    let var$1;
    var$1 = ra_RWGBiomes_baseHotForest;
    rbr_RealisticBiomeBase_$callClinit();
    rbr_RealisticBiomeBase__init_($this, 0, var$1, rbr_RealisticBiomeBase_coastDunes, ra_RWGBiomes_baseRiverOasis);
    $this.$terrain4 = rt_TerrainDuneValley__init_(220.0);
    var$1 = new rs_SurfaceDuneValley;
    nmi_Blocks_$callClinit();
    rs_SurfaceDuneValley__init_(var$1, nmi_Blocks_grass, nmi_Blocks_dirt, 220.0, 0, 1);
    $this.$surface29 = var$1;
},
rbrs_RealisticBiomeDuneValleyForest__init_0 = () => {
    let var_0 = new rbrs_RealisticBiomeDuneValleyForest();
    rbrs_RealisticBiomeDuneValleyForest__init_(var_0);
    return var_0;
},
rbrs_RealisticBiomeDuneValleyForest_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return rt_TerrainDuneValley_generateNoise($this.$terrain4, $perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbrs_RealisticBiomeDuneValleyForest_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    rs_SurfaceDuneValley_paintTerrain($this.$surface29, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
};
function rbrs_RealisticBiomeSavanna() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$terrain21 = null;
    a.$surface17 = null;
}
let rbrs_RealisticBiomeSavanna__init_ = $this => {
    let var$1, var$2;
    var$1 = ra_RWGBiomes_baseHotPlains;
    rbr_RealisticBiomeBase_$callClinit();
    rbr_RealisticBiomeBase__init_($this, 0, var$1, rbr_RealisticBiomeBase_coastDunes, ra_RWGBiomes_baseRiverHot);
    $this.$terrain21 = new rt_TerrainGrasslandFlats;
    var$2 = new rs_SurfaceGrasslandMix1;
    nmi_Blocks_$callClinit();
    rs_SurfaceGrasslandMix1__init_(var$2, nmi_Blocks_grass, nmi_Blocks_dirt, nmi_Blocks_sand, nmi_Blocks_stone, nmi_Blocks_cobblestone, 13.0, 0.27000001072883606);
    $this.$surface17 = var$2;
},
rbrs_RealisticBiomeSavanna__init_0 = () => {
    let var_0 = new rbrs_RealisticBiomeSavanna();
    rbrs_RealisticBiomeSavanna__init_(var_0);
    return var_0;
},
rbrs_RealisticBiomeSavanna_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return rt_TerrainGrasslandFlats_generateNoise($this.$terrain21, $perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbrs_RealisticBiomeSavanna_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    rs_SurfaceGrasslandMix1_paintTerrain($this.$surface17, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
};
function rbrs_RealisticBiomeSavannaForest() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$terrain6 = null;
    a.$surface23 = null;
}
let rbrs_RealisticBiomeSavannaForest__init_0 = $this => {
    let var$1, var$2;
    var$1 = ra_RWGBiomes_baseHotPlains;
    rbr_RealisticBiomeBase_$callClinit();
    rbr_RealisticBiomeBase__init_($this, 0, var$1, rbr_RealisticBiomeBase_coastDunes, ra_RWGBiomes_baseRiverHot);
    $this.$terrain6 = new rt_TerrainGrasslandMountains;
    var$2 = new rs_SurfaceMountainStone;
    nmi_Blocks_$callClinit();
    rs_SurfaceMountainStone__init_(var$2, nmi_Blocks_grass, nmi_Blocks_dirt, 0, null, 0.6000000238418579);
    $this.$surface23 = var$2;
},
rbrs_RealisticBiomeSavannaForest__init_ = () => {
    let var_0 = new rbrs_RealisticBiomeSavannaForest();
    rbrs_RealisticBiomeSavannaForest__init_0(var_0);
    return var_0;
},
rbrs_RealisticBiomeSavannaForest_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return rt_TerrainGrasslandMountains_generateNoise($this.$terrain6, $perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbrs_RealisticBiomeSavannaForest_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    rs_SurfaceMountainStone_paintTerrain($this.$surface23, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
};
function rbrs_RealisticBiomeSavannaDunes() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$terrain11 = null;
    a.$surface19 = null;
    a.$riverSurface = null;
}
let rbrs_RealisticBiomeSavannaDunes__init_ = $this => {
    let var$1;
    var$1 = ra_RWGBiomes_baseHotPlains;
    rbr_RealisticBiomeBase_$callClinit();
    rbr_RealisticBiomeBase__init_($this, 0, var$1, rbr_RealisticBiomeBase_coastDunes, ra_RWGBiomes_baseRiverHot);
    $this.$terrain11 = rt_TerrainDuneValley__init_(300.0);
    var$1 = new rs_SurfaceDuneValley;
    nmi_Blocks_$callClinit();
    rs_SurfaceDuneValley__init_(var$1, nmi_Blocks_grass, nmi_Blocks_dirt, 300.0, 1, 1);
    $this.$surface19 = var$1;
    $this.$riverSurface = rsr_SurfaceRiverOasis__init_();
},
rbrs_RealisticBiomeSavannaDunes__init_0 = () => {
    let var_0 = new rbrs_RealisticBiomeSavannaDunes();
    rbrs_RealisticBiomeSavannaDunes__init_(var_0);
    return var_0;
},
rbrs_RealisticBiomeSavannaDunes_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return rt_TerrainDuneValley_generateNoise($this.$terrain11, $perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbrs_RealisticBiomeSavannaDunes_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    rs_SurfaceDuneValley_paintTerrain($this.$surface19, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
    rsr_SurfaceRiverOasis_paintTerrain($this.$riverSurface, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
};
function rbrs_RealisticBiomeStoneMountains() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$terrain5 = null;
    a.$surface1 = null;
    a.$riverSurface0 = null;
}
let rbrs_RealisticBiomeStoneMountains__init_ = $this => {
    let var$1, var$2;
    var$1 = ra_RWGBiomes_baseHotPlains;
    rbr_RealisticBiomeBase_$callClinit();
    rbr_RealisticBiomeBase__init_($this, 0, var$1, rbr_RealisticBiomeBase_coastDunes, ra_RWGBiomes_baseRiverOasis);
    $this.$terrain5 = rt_TerrainHilly__init_(230.0, 120.0, 0.0);
    var$2 = new rs_SurfaceMountainStoneMix1;
    nmi_Blocks_$callClinit();
    rs_SurfaceMountainStoneMix1__init_(var$2, nmi_Blocks_grass, nmi_Blocks_dirt, 0, null, 0.0, 1.5, 60.0, 65.0, 1.5, nmi_Blocks_stone, 0.07999999821186066);
    $this.$surface1 = var$2;
    $this.$riverSurface0 = rsr_SurfaceRiverOasis__init_();
},
rbrs_RealisticBiomeStoneMountains__init_0 = () => {
    let var_0 = new rbrs_RealisticBiomeStoneMountains();
    rbrs_RealisticBiomeStoneMountains__init_(var_0);
    return var_0;
},
rbrs_RealisticBiomeStoneMountains_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return rt_TerrainHilly_generateNoise($this.$terrain5, $perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbrs_RealisticBiomeStoneMountains_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    rs_SurfaceMountainStoneMix1_paintTerrain($this.$surface1, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
    rsr_SurfaceRiverOasis_paintTerrain($this.$riverSurface0, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
};
function rbrs_RealisticBiomeStoneMountainsCactus() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$terrain33 = null;
    a.$surface28 = null;
    a.$riverSurface4 = null;
}
let rbrs_RealisticBiomeStoneMountainsCactus__init_ = $this => {
    let var$1, var$2;
    var$1 = ra_RWGBiomes_baseHotPlains;
    rbr_RealisticBiomeBase_$callClinit();
    rbr_RealisticBiomeBase__init_($this, 0, var$1, rbr_RealisticBiomeBase_coastDunes, ra_RWGBiomes_baseRiverOasis);
    $this.$terrain33 = rt_TerrainHilly__init_(230.0, 120.0, 0.0);
    var$2 = new rs_SurfaceMountainStoneMix1;
    nmi_Blocks_$callClinit();
    rs_SurfaceMountainStoneMix1__init_(var$2, nmi_Blocks_grass, nmi_Blocks_dirt, 0, null, 0.0, 1.5, 60.0, 65.0, 1.5, nmi_Blocks_stone, 0.20000000298023224);
    $this.$surface28 = var$2;
    $this.$riverSurface4 = rsr_SurfaceRiverOasis__init_();
},
rbrs_RealisticBiomeStoneMountainsCactus__init_0 = () => {
    let var_0 = new rbrs_RealisticBiomeStoneMountainsCactus();
    rbrs_RealisticBiomeStoneMountainsCactus__init_(var_0);
    return var_0;
},
rbrs_RealisticBiomeStoneMountainsCactus_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return rt_TerrainHilly_generateNoise($this.$terrain33, $perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbrs_RealisticBiomeStoneMountainsCactus_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    rs_SurfaceMountainStoneMix1_paintTerrain($this.$surface28, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
    rsr_SurfaceRiverOasis_paintTerrain($this.$riverSurface4, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
};
function rbrs_RealisticBiomeHotForest() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$terrain = null;
    a.$surface9 = null;
}
let rbrs_RealisticBiomeHotForest__init_ = $this => {
    let var$1, var$2, var$3;
    var$1 = ra_RWGBiomes_baseHotForest;
    rbr_RealisticBiomeBase_$callClinit();
    rbr_RealisticBiomeBase__init_($this, 0, var$1, rbr_RealisticBiomeBase_coastDunes, ra_RWGBiomes_baseRiverHot);
    $this.$terrain = new rt_TerrainGrasslandFlats;
    var$2 = new rs_SurfaceGrasslandMixBig;
    nmi_Blocks_$callClinit();
    var$3 = nmi_Blocks_sand;
    rs_SurfaceGrasslandMixBig__init_(var$2, var$3, var$3, nmi_Blocks_grass, nmi_Blocks_dirt, nmi_Blocks_stone, nmi_Blocks_cobblestone, 60.0, (-0.14000000059604645), 14.0, 0.25);
    $this.$surface9 = var$2;
},
rbrs_RealisticBiomeHotForest__init_0 = () => {
    let var_0 = new rbrs_RealisticBiomeHotForest();
    rbrs_RealisticBiomeHotForest__init_(var_0);
    return var_0;
},
rbrs_RealisticBiomeHotForest_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return rt_TerrainGrasslandFlats_generateNoise($this.$terrain, $perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbrs_RealisticBiomeHotForest_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    rs_SurfaceGrasslandMixBig_paintTerrain($this.$surface9, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
};
function rbrl_RealisticBiomeHotRedwood() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$terrain28 = null;
    a.$surface11 = null;
}
let rbrl_RealisticBiomeHotRedwood__init_ = $this => {
    let var$1, var$2, var$3;
    var$1 = ra_RWGBiomes_baseHotForest;
    rbr_RealisticBiomeBase_$callClinit();
    rbr_RealisticBiomeBase__init_($this, 0, var$1, rbr_RealisticBiomeBase_coastDunes, ra_RWGBiomes_baseRiverHot);
    $this.$terrain28 = new rt_TerrainGrasslandFlats;
    var$2 = new rs_SurfaceGrasslandMixBig;
    nmi_Blocks_$callClinit();
    var$3 = nmi_Blocks_sand;
    rs_SurfaceGrasslandMixBig__init_(var$2, var$3, var$3, nmi_Blocks_grass, nmi_Blocks_dirt, nmi_Blocks_stone, nmi_Blocks_cobblestone, 60.0, (-0.14000000059604645), 14.0, 0.25);
    $this.$surface11 = var$2;
},
rbrl_RealisticBiomeHotRedwood__init_0 = () => {
    let var_0 = new rbrl_RealisticBiomeHotRedwood();
    rbrl_RealisticBiomeHotRedwood__init_(var_0);
    return var_0;
},
rbrl_RealisticBiomeHotRedwood_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return rt_TerrainGrasslandFlats_generateNoise($this.$terrain28, $perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbrl_RealisticBiomeHotRedwood_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    rs_SurfaceGrasslandMixBig_paintTerrain($this.$surface11, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
};
function rbrs_RealisticBiomeCanyonForest() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$terrain22 = null;
    a.$surface25 = null;
}
let rbrs_RealisticBiomeCanyonForest__init_ = $this => {
    let var$1, var$2;
    var$1 = ra_RWGBiomes_baseHotForest;
    rbr_RealisticBiomeBase_$callClinit();
    rbr_RealisticBiomeBase__init_($this, 0, var$1, rbr_RealisticBiomeBase_coastDunes, ra_RWGBiomes_baseRiverOasis);
    $this.$terrain22 = rt_TerrainCanyon__init_(1, 35.0, 160.0, 60.0, 40.0, 69.0);
    var$1 = new rs_SurfaceCanyon;
    nmi_Blocks_$callClinit();
    var$2 = nmi_Blocks_sand;
    rs_SurfaceCanyon__init_(var$1, var$2, var$2, 1, 47);
    $this.$surface25 = var$1;
},
rbrs_RealisticBiomeCanyonForest__init_0 = () => {
    let var_0 = new rbrs_RealisticBiomeCanyonForest();
    rbrs_RealisticBiomeCanyonForest__init_(var_0);
    return var_0;
},
rbrs_RealisticBiomeCanyonForest_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return rt_TerrainCanyon_generateNoise($this.$terrain22, $perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbrs_RealisticBiomeCanyonForest_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    rs_SurfaceCanyon_paintTerrain($this.$surface25, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
};
function rbrs_RealisticBiomeMesaPlains() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$terrain17 = null;
    a.$surface15 = null;
}
let rbrs_RealisticBiomeMesaPlains__init_ = $this => {
    let var$1, var$2;
    var$1 = ra_RWGBiomes_baseHotDesert;
    rbr_RealisticBiomeBase_$callClinit();
    rbr_RealisticBiomeBase__init_($this, 0, var$1, rbr_RealisticBiomeBase_coastDunes, ra_RWGBiomes_baseRiverHot);
    $this.$terrain17 = new rt_TerrainMesa;
    var$1 = new rs_SurfaceCanyon;
    nmi_Blocks_$callClinit();
    var$2 = nmi_Blocks_sand;
    rs_SurfaceCanyon__init_(var$1, var$2, var$2, 1, 20);
    $this.$surface15 = var$1;
},
rbrs_RealisticBiomeMesaPlains__init_0 = () => {
    let var_0 = new rbrs_RealisticBiomeMesaPlains();
    rbrs_RealisticBiomeMesaPlains__init_(var_0);
    return var_0;
},
rbrs_RealisticBiomeMesaPlains_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return rt_TerrainMesa_generateNoise($this.$terrain17, $perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbrs_RealisticBiomeMesaPlains_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    rs_SurfaceCanyon_paintTerrain($this.$surface15, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
};
function rbrd_RealisticBiomeDesert() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$terrain29 = null;
    a.$surface7 = null;
    a.$riverSurface5 = null;
}
let rbrd_RealisticBiomeDesert__init_ = $this => {
    let var$1, var$2;
    var$1 = ra_RWGBiomes_baseHotDesert;
    rbr_RealisticBiomeBase_$callClinit();
    rbr_RealisticBiomeBase__init_($this, 0, var$1, rbr_RealisticBiomeBase_coastDunes, ra_RWGBiomes_baseRiverOasis);
    $this.$terrain29 = rt_TerrainHilly__init_(150.0, 50.0, 0.0);
    var$2 = new rs_SurfaceDesertMountain;
    nmi_Blocks_$callClinit();
    rs_SurfaceDesertMountain__init_(var$2, nmi_Blocks_sand, nmi_Blocks_sandstone, 0, null, 0.0, 1.5, 60.0, 65.0, 1.5);
    $this.$surface7 = var$2;
    $this.$riverSurface5 = rsr_SurfaceRiverOasis__init_();
},
rbrd_RealisticBiomeDesert__init_0 = () => {
    let var_0 = new rbrd_RealisticBiomeDesert();
    rbrd_RealisticBiomeDesert__init_(var_0);
    return var_0;
},
rbrd_RealisticBiomeDesert_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return rt_TerrainHilly_generateNoise($this.$terrain29, $perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbrd_RealisticBiomeDesert_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    rs_SurfaceDesertMountain_paintTerrain($this.$surface7, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
    rsr_SurfaceRiverOasis_paintTerrain($this.$riverSurface5, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
};
function rbrd_RealisticBiomeDesertMountains() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$terrain16 = null;
    a.$surface4 = null;
    a.$riverSurface1 = null;
}
let rbrd_RealisticBiomeDesertMountains__init_0 = $this => {
    let var$1, var$2;
    var$1 = ra_RWGBiomes_baseHotDesert;
    rbr_RealisticBiomeBase_$callClinit();
    rbr_RealisticBiomeBase__init_($this, 0, var$1, rbr_RealisticBiomeBase_coastDunes, ra_RWGBiomes_baseRiverOasis);
    $this.$terrain16 = rt_TerrainHilly__init_(230.0, 120.0, 0.0);
    var$2 = new rs_SurfaceDesertMountain;
    nmi_Blocks_$callClinit();
    rs_SurfaceDesertMountain__init_(var$2, nmi_Blocks_sand, nmi_Blocks_sandstone, 0, null, 0.0, 1.5, 60.0, 65.0, 1.5);
    $this.$surface4 = var$2;
    $this.$riverSurface1 = rsr_SurfaceRiverOasis__init_();
},
rbrd_RealisticBiomeDesertMountains__init_ = () => {
    let var_0 = new rbrd_RealisticBiomeDesertMountains();
    rbrd_RealisticBiomeDesertMountains__init_0(var_0);
    return var_0;
},
rbrd_RealisticBiomeDesertMountains_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return rt_TerrainHilly_generateNoise($this.$terrain16, $perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbrd_RealisticBiomeDesertMountains_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    rs_SurfaceDesertMountain_paintTerrain($this.$surface4, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
    rsr_SurfaceRiverOasis_paintTerrain($this.$riverSurface1, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
};
function rbrd_RealisticBiomeDuneValley() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$terrain36 = null;
    a.$surface39 = null;
    a.$riverSurface6 = null;
}
let rbrd_RealisticBiomeDuneValley__init_0 = $this => {
    let var$1, var$2, var$3, var$4, var$5;
    var$1 = ra_RWGBiomes_baseHotDesert;
    rbr_RealisticBiomeBase_$callClinit();
    rbr_RealisticBiomeBase__init_($this, 0, var$1, rbr_RealisticBiomeBase_coastDunes, ra_RWGBiomes_baseRiverOasis);
    $this.$terrain36 = new rt_TerrainDunes;
    var$2 = new rs_SurfaceDesert;
    nmi_Blocks_$callClinit();
    var$3 = nmi_Blocks_sand;
    var$1 = nmi_Blocks_sandstone;
    var$4 = nmi_Blocks_stone;
    var$5 = nmi_Blocks_cobblestone;
    rs_SurfaceBase__init_(var$2, var$3, var$3);
    var$2.$bottomBlock0 = var$1;
    var$2.$cliffBlock10 = var$4;
    var$2.$cliffBlock2 = var$5;
    $this.$surface39 = var$2;
    $this.$riverSurface6 = rsr_SurfaceRiverOasis__init_();
},
rbrd_RealisticBiomeDuneValley__init_ = () => {
    let var_0 = new rbrd_RealisticBiomeDuneValley();
    rbrd_RealisticBiomeDuneValley__init_0(var_0);
    return var_0;
},
rbrd_RealisticBiomeDuneValley_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return rt_TerrainDunes_generateNoise($this.$terrain36, $perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbrd_RealisticBiomeDuneValley_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    let var$15, var$16, var$17, var$18, var$19, var$20, var$21, var$22;
    var$15 = $this.$surface39;
    var$16 = !(ru_CliffCalculator_calc($x, $y, $noise) > 2.799999952316284) ? 0 : 1;
    var$17 = 255;
    var$18 = (($y * 16 | 0) + $x | 0) * 256 | 0;
    var$19 = $depth;
    while (var$17 > (-1)) {
        var$20 = $blocks.data;
        var$21 = var$18 + var$17 | 0;
        var$22 = var$20[var$21];
        nmi_Blocks_$callClinit();
        if (var$22 === nmi_Blocks_air)
            var$19 = (-1);
        else if (var$22 === nmi_Blocks_stone) {
            var$19 = var$19 + 1 | 0;
            if (!var$16) {
                if (var$19 < 6) {
                    if (!var$19 && var$17 > 61)
                        var$20[var$21] = var$15.$topBlock0;
                    else if (var$19 >= 4)
                        var$20[var$21] = var$15.$bottomBlock0;
                    else
                        var$20[var$21] = var$15.$fillerBlock0;
                }
            } else if (var$19 > (-1) && var$19 < 2)
                var$20[var$21] = aw_JavaRandom_nextInt($rand, 3) ? var$15.$cliffBlock10 : var$15.$cliffBlock2;
            else if (var$19 < 10)
                var$20[var$21] = var$15.$cliffBlock10;
        }
        var$17 = var$17 + (-1) | 0;
    }
    rsr_SurfaceRiverOasis_paintTerrain($this.$riverSurface6, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
};
function rbrd_RealisticBiomeOasis() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$terrain8 = null;
    a.$surface = null;
    a.$riverSurface7 = null;
}
let rbrd_RealisticBiomeOasis__init_ = $this => {
    let var$1;
    var$1 = ra_RWGBiomes_baseOasis;
    rbr_RealisticBiomeBase_$callClinit();
    rbr_RealisticBiomeBase__init_($this, 0, var$1, rbr_RealisticBiomeBase_coastDunes, ra_RWGBiomes_baseRiverOasis);
    $this.$terrain8 = rt_TerrainHilly__init_0(230.0, 120.0, 20.0, 60.0, 63.0);
    var$1 = new rs_SurfaceDesertOasis;
    nmi_Blocks_$callClinit();
    rs_SurfaceDesertOasis__init_(var$1, nmi_Blocks_grass, nmi_Blocks_dirt, nmi_Blocks_stone, nmi_Blocks_cobblestone, 0, 0);
    $this.$surface = var$1;
    $this.$riverSurface7 = rsr_SurfaceRiverOasis__init_();
},
rbrd_RealisticBiomeOasis__init_0 = () => {
    let var_0 = new rbrd_RealisticBiomeOasis();
    rbrd_RealisticBiomeOasis__init_(var_0);
    return var_0;
},
rbrd_RealisticBiomeOasis_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return rt_TerrainHilly_generateNoise($this.$terrain8, $perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbrd_RealisticBiomeOasis_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    rs_SurfaceDesertOasis_paintTerrain($this.$surface, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
    rsr_SurfaceRiverOasis_paintTerrain($this.$riverSurface7, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
};
function rbrr_RealisticBiomeRedDesertMountains() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$terrain7 = null;
    a.$surface0 = null;
    a.$riverSurface3 = null;
}
let rbrr_RealisticBiomeRedDesertMountains__init_ = $this => {
    let var$1, var$2;
    var$1 = ra_RWGBiomes_baseHotDesert;
    rbr_RealisticBiomeBase_$callClinit();
    rbr_RealisticBiomeBase__init_($this, 0, var$1, rbr_RealisticBiomeBase_coastDunes, ra_RWGBiomes_baseRiverOasis);
    $this.$terrain7 = rt_TerrainHilly__init_(230.0, 120.0, 0.0);
    var$1 = new rs_SurfaceRedDesert;
    nmi_Blocks_$callClinit();
    var$2 = nmi_Blocks_sand;
    rs_SurfaceBase__init_(var$1, var$2, var$2);
    var$1.$bottomBlock = nmi_Blocks_sandstone;
    var$1.$cliffBlock14 = nmi_Blocks_stained_hardened_clay;
    $this.$surface0 = var$1;
    $this.$riverSurface3 = rsr_SurfaceRiverOasis__init_();
},
rbrr_RealisticBiomeRedDesertMountains__init_0 = () => {
    let var_0 = new rbrr_RealisticBiomeRedDesertMountains();
    rbrr_RealisticBiomeRedDesertMountains__init_(var_0);
    return var_0;
},
rbrr_RealisticBiomeRedDesertMountains_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return rt_TerrainHilly_generateNoise($this.$terrain7, $perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbrr_RealisticBiomeRedDesertMountains_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    let var$15, var$16, var$17, var$18, var$19, var$20, var$21, var$22, var$23;
    var$15 = $this.$surface0;
    var$16 = !(ru_CliffCalculator_calc($x, $y, $noise) > 1.399999976158142) ? 0 : 1;
    var$17 = 255;
    var$18 = (($y * 16 | 0) + $x | 0) * 256 | 0;
    var$19 = $depth;
    while (var$17 > (-1)) {
        var$20 = $blocks.data;
        var$21 = var$18 + var$17 | 0;
        var$22 = var$20[var$21];
        nmi_Blocks_$callClinit();
        if (var$22 === nmi_Blocks_air)
            var$19 = (-1);
        else if (var$22 === nmi_Blocks_stone) {
            var$19 = var$19 + 1 | 0;
            if (var$16) {
                if (var$19 < 6) {
                    var$23 = $metadata.data;
                    var$20[var$21] = var$15.$cliffBlock14;
                    var$23[var$21] = 14;
                }
            } else if (var$19 < 6) {
                if (!var$19 && var$17 > 61) {
                    var$23 = $metadata.data;
                    var$20[var$21] = var$15.$topBlock0;
                    var$23[var$21] = 1;
                } else if (var$19 >= 4)
                    var$20[var$21] = var$15.$bottomBlock;
                else {
                    var$23 = $metadata.data;
                    var$20[var$21] = var$15.$fillerBlock0;
                    var$23[var$21] = 1;
                }
            }
        }
        var$17 = var$17 + (-1) | 0;
    }
    rsr_SurfaceRiverOasis_paintTerrain($this.$riverSurface3, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
};
function rbrr_RealisticBiomeRedOasis() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$terrain31 = null;
    a.$surface33 = null;
    a.$riverSurface8 = null;
}
let rbrr_RealisticBiomeRedOasis__init_0 = $this => {
    let var$1, var$2, var$3, var$4;
    var$1 = ra_RWGBiomes_baseOasis;
    rbr_RealisticBiomeBase_$callClinit();
    rbr_RealisticBiomeBase__init_($this, 0, var$1, rbr_RealisticBiomeBase_coastDunes, ra_RWGBiomes_baseRiverOasis);
    $this.$terrain31 = rt_TerrainHilly__init_0(230.0, 120.0, 20.0, 60.0, 63.0);
    var$1 = new rs_SurfaceDesertOasis;
    nmi_Blocks_$callClinit();
    var$2 = nmi_Blocks_grass;
    var$3 = nmi_Blocks_dirt;
    var$4 = nmi_Blocks_stained_hardened_clay;
    rs_SurfaceDesertOasis__init_(var$1, var$2, var$3, var$4, var$4, 1, 1);
    $this.$surface33 = var$1;
    $this.$riverSurface8 = rsr_SurfaceRiverOasis__init_();
},
rbrr_RealisticBiomeRedOasis__init_ = () => {
    let var_0 = new rbrr_RealisticBiomeRedOasis();
    rbrr_RealisticBiomeRedOasis__init_0(var_0);
    return var_0;
},
rbrr_RealisticBiomeRedOasis_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return rt_TerrainHilly_generateNoise($this.$terrain31, $perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbrr_RealisticBiomeRedOasis_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    rs_SurfaceDesertOasis_paintTerrain($this.$surface33, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
    rsr_SurfaceRiverOasis_paintTerrain($this.$riverSurface8, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
};
function rbrr_RealisticBiomeCanyon() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$terrain19 = null;
    a.$surface21 = null;
}
let rbrr_RealisticBiomeCanyon__init_0 = $this => {
    let var$1, var$2;
    var$1 = ra_RWGBiomes_baseHotPlains;
    rbr_RealisticBiomeBase_$callClinit();
    rbr_RealisticBiomeBase__init_($this, 0, var$1, rbr_RealisticBiomeBase_coastDunes, ra_RWGBiomes_baseRiverOasis);
    $this.$terrain19 = rt_TerrainCanyon__init_(1, 35.0, 160.0, 60.0, 40.0, 69.0);
    var$1 = new rs_SurfaceCanyon;
    nmi_Blocks_$callClinit();
    var$2 = nmi_Blocks_sand;
    rs_SurfaceCanyon__init_(var$1, var$2, var$2, 1, 0);
    $this.$surface21 = var$1;
},
rbrr_RealisticBiomeCanyon__init_ = () => {
    let var_0 = new rbrr_RealisticBiomeCanyon();
    rbrr_RealisticBiomeCanyon__init_0(var_0);
    return var_0;
},
rbrr_RealisticBiomeCanyon_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return rt_TerrainCanyon_generateNoise($this.$terrain19, $perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbrr_RealisticBiomeCanyon_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    rs_SurfaceCanyon_paintTerrain($this.$surface21, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
};
function rbrr_RealisticBiomeMesa() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$terrain25 = null;
    a.$surface24 = null;
    a.$riverSurface2 = null;
}
let rbrr_RealisticBiomeMesa__init_ = $this => {
    let var$1, var$2, var$3, var$4, var$5, var$6, var$7, var$8, var$9;
    var$1 = ra_RWGBiomes_baseHotDesert;
    rbr_RealisticBiomeBase_$callClinit();
    rbr_RealisticBiomeBase__init_($this, 0, var$1, rbr_RealisticBiomeBase_coastDunes, ra_RWGBiomes_baseRiverOasis);
    $this.$terrain25 = new rt_TerrainMesa;
    var$1 = new rs_SurfaceMesa;
    nmi_Blocks_$callClinit();
    var$2 = nmi_Blocks_sand;
    rs_SurfaceBase__init_(var$1, var$2, var$2);
    var$1.$claycolor0 = $rt_createIntArray(100);
    var$1.$blockByte0 = 0;
    var$1.$blockByte0 = 1;
    var$3 = $rt_createIntArray(3).data;
    var$3[0] = 1;
    var$3[1] = 8;
    var$3[2] = 0;
    var$4 = ru_NoiseSelector_createNoiseGenerator(Long_fromInt(2));
    var$5 = 0;
    while (var$5 < 100) {
        var$6 = var$5;
        var$7 = Math.fround(Math.fround(var$6) / 3.0);
        var$8 = var$4;
        var$9 = Math.fround(Math.fround(Math.fround(ru_PerlinNoise_noise1(var$8, var$7) * 3.0) + Math.fround(ru_PerlinNoise_noise1(var$8, Math.fround(Math.fround(var$6) / 1.0)) * 0.30000001192092896)) + 1.5);
        if (var$9 >= 3.0)
            var$9 = 2.9000000953674316;
        else if (var$9 < 0.0)
            var$9 = 0.0;
        var$1.$claycolor0.data[var$5] = var$3[var$9 | 0];
        var$5 = var$5 + 1 | 0;
    }
    $this.$surface24 = var$1;
    $this.$riverSurface2 = rsr_SurfaceRiverOasis__init_();
},
rbrr_RealisticBiomeMesa__init_0 = () => {
    let var_0 = new rbrr_RealisticBiomeMesa();
    rbrr_RealisticBiomeMesa__init_(var_0);
    return var_0;
},
rbrr_RealisticBiomeMesa_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return rt_TerrainMesa_generateNoise($this.$terrain25, $perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbrr_RealisticBiomeMesa_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    rs_SurfaceMesa_paintTerrain($this.$surface24, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
    rsr_SurfaceRiverOasis_paintTerrain($this.$riverSurface2, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
};
function rbrl_RealisticBiomeHighRainforest() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$terrain30 = null;
    a.$surface32 = null;
    a.$largeTreeSeed = Long_ZERO;
}
let rbrl_RealisticBiomeHighRainforest__init_0 = $this => {
    let var$1;
    rbr_RealisticBiomeBase__init_0($this, 0, ra_RWGBiomes_baseHighRainforest);
    $this.$largeTreeSeed = (-9223372036854775808n);
    $this.$terrain30 = rt_TerrainHighland__init_(0.0, 140.0, 68.0, 200.0);
    var$1 = new rs_SurfaceGrassland;
    nmi_Blocks_$callClinit();
    rs_SurfaceGrassland__init_(var$1, nmi_Blocks_grass, nmi_Blocks_dirt, nmi_Blocks_stone, nmi_Blocks_cobblestone);
    $this.$surface32 = var$1;
},
rbrl_RealisticBiomeHighRainforest__init_ = () => {
    let var_0 = new rbrl_RealisticBiomeHighRainforest();
    rbrl_RealisticBiomeHighRainforest__init_0(var_0);
    return var_0;
},
rbrl_RealisticBiomeHighRainforest_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return rt_TerrainHighland_generateNoise($this.$terrain30, $perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbrl_RealisticBiomeHighRainforest_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    rs_SurfaceGrassland_paintTerrain($this.$surface32, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
};
function rbrl_RealisticBiomeJungleHills() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$terrain20 = null;
    a.$surface18 = null;
}
let rbrl_RealisticBiomeJungleHills__init_ = $this => {
    let var$1;
    rbr_RealisticBiomeBase__init_0($this, 0, ra_RWGBiomes_baseJungleHills);
    $this.$terrain20 = rt_TerrainHilly__init_(230.0, 120.0, 50.0);
    var$1 = new rs_SurfaceMountainStone;
    nmi_Blocks_$callClinit();
    rs_SurfaceMountainStone__init_0(var$1, nmi_Blocks_grass, nmi_Blocks_dirt, 0, null, 1.0, 1.5, 60.0, 65.0, 1.5);
    $this.$surface18 = var$1;
},
rbrl_RealisticBiomeJungleHills__init_0 = () => {
    let var_0 = new rbrl_RealisticBiomeJungleHills();
    rbrl_RealisticBiomeJungleHills__init_(var_0);
    return var_0;
},
rbrl_RealisticBiomeJungleHills_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return rt_TerrainHilly_generateNoise($this.$terrain20, $perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbrl_RealisticBiomeJungleHills_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    rs_SurfaceMountainStone_paintTerrain($this.$surface18, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
};
function rbrl_RealisticBiomeJungleCanyon() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$terrain3 = null;
    a.$surface26 = null;
}
let rbrl_RealisticBiomeJungleCanyon__init_0 = $this => {
    let var$1;
    rbr_RealisticBiomeBase__init_0($this, 0, ra_RWGBiomes_baseJungleCanyon);
    $this.$terrain3 = rt_TerrainCanyon__init_(1, 35.0, 160.0, 60.0, 40.0, 69.0);
    var$1 = new rs_SurfaceGrassCanyon;
    nmi_Blocks_$callClinit();
    rs_SurfaceBase__init_(var$1, nmi_Blocks_grass, nmi_Blocks_dirt);
    var$1.$claycolor = 0;
    $this.$surface26 = var$1;
},
rbrl_RealisticBiomeJungleCanyon__init_ = () => {
    let var_0 = new rbrl_RealisticBiomeJungleCanyon();
    rbrl_RealisticBiomeJungleCanyon__init_0(var_0);
    return var_0;
},
rbrl_RealisticBiomeJungleCanyon_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return rt_TerrainCanyon_generateNoise($this.$terrain3, $perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbrl_RealisticBiomeJungleCanyon_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    let var$15;
    $rand = $this.$surface26;
    $j = !(ru_CliffCalculator_calc($x, $y, $noise) > 1.2999999523162842) ? 0 : 1;
    var$15 = 255;
    $x = (($y * 16 | 0) + $x | 0) * 256 | 0;
    while (var$15 > (-1)) {
        $base = $blocks.data;
        $y = $x + var$15 | 0;
        $perlin = $base[$y];
        nmi_Blocks_$callClinit();
        if ($perlin === nmi_Blocks_air)
            $depth = (-1);
        else if ($perlin === nmi_Blocks_stone) {
            $depth = $depth + 1 | 0;
            if ($depth > (-1) && $depth < 12) {
                if ($j) {
                    $noise = $metadata.data;
                    $base[$y] = nmi_Blocks_stained_hardened_clay;
                    $noise[$y] = $rand.$claycolor;
                } else if ($depth > 4) {
                    $noise = $metadata.data;
                    $base[$y] = nmi_Blocks_stained_hardened_clay;
                    $noise[$y] = $rand.$claycolor;
                } else if ($depth)
                    $base[$y] = $rand.$fillerBlock0;
                else
                    $base[$y] = $rand.$topBlock0;
            } else if (var$15 > 63) {
                $noise = $metadata.data;
                $base[$y] = nmi_Blocks_stained_hardened_clay;
                $noise[$y] = $rand.$claycolor;
            }
        }
        var$15 = var$15 + (-1) | 0;
    }
};
function rbrl_RealisticBiomeRedwoodJungle() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$terrain9 = null;
    a.$surface5 = null;
}
let rbrl_RealisticBiomeRedwoodJungle__init_ = $this => {
    let var$1;
    rbr_RealisticBiomeBase__init_0($this, 0, ra_RWGBiomes_baseRedwoodJungle);
    $this.$terrain9 = rt_TerrainHilly__init_(230.0, 100.0, 0.0);
    var$1 = new rs_SurfaceGrassland;
    nmi_Blocks_$callClinit();
    rs_SurfaceGrassland__init_(var$1, nmi_Blocks_grass, nmi_Blocks_dirt, nmi_Blocks_stone, nmi_Blocks_cobblestone);
    $this.$surface5 = var$1;
},
rbrl_RealisticBiomeRedwoodJungle__init_0 = () => {
    let var_0 = new rbrl_RealisticBiomeRedwoodJungle();
    rbrl_RealisticBiomeRedwoodJungle__init_(var_0);
    return var_0;
},
rbrl_RealisticBiomeRedwoodJungle_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return rt_TerrainHilly_generateNoise($this.$terrain9, $perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbrl_RealisticBiomeRedwoodJungle_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    rs_SurfaceGrassland_paintTerrain($this.$surface5, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
};
function rbrc_RealisticBiomeCoastIce() {
    rbr_RealisticBiomeBase.call(this);
    this.$surface41 = null;
}
let rbrc_RealisticBiomeCoastIce__init_ = $this => {
    let var$1, var$2;
    rbr_RealisticBiomeBase__init_0($this, 0, ra_RWGBiomes_baseSnowDesert);
    var$1 = new rs_SurfaceGrassland;
    nmi_Blocks_$callClinit();
    var$2 = nmi_Blocks_packed_ice;
    rs_SurfaceGrassland__init_(var$1, var$2, var$2, var$2, nmi_Blocks_ice);
    $this.$surface41 = var$1;
},
rbrc_RealisticBiomeCoastIce__init_0 = () => {
    let var_0 = new rbrc_RealisticBiomeCoastIce();
    rbrc_RealisticBiomeCoastIce__init_(var_0);
    return var_0;
},
rbrc_RealisticBiomeCoastIce_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    let var$8, $start, var$10, $h, $c, $st;
    $river = $river > 0.5 ? 1.0 : Math.fround($river * 2.0);
    var$8 = $x;
    $start = Math.fround(Math.fround(var$8) / 90.0);
    var$10 = $y;
    $border = Math.fround(Math.fround(var$10) / 90.0);
    $cell = $perlin;
    $start = Math.fround(Math.fround(Math.fround(ru_PerlinNoise_noise2($cell, $start, $border) * 1.0) + Math.fround(ru_PerlinNoise_noise2($cell, Math.fround(Math.fround(var$8) / 40.0), Math.fround(Math.fround(var$10) / 40.0)) * 0.15000000596046448)) + Math.fround(ru_PerlinNoise_noise2($cell, Math.fround(Math.fround(var$8) / 9.0), Math.fround(Math.fround(var$10) / 9.0)) * 0.07000000029802322));
    $h = 0.0;
    $c = 0.0;
    $st = $ocean + $start;
    if (Math.fround($st) > 1.399999976158142)
        $c = Math.fround((Math.fround($st) > 1.5 ? 0.10000000149011612 : Math.fround(Math.fround($st) - 1.399999976158142)) * Math.fround(250.0 + Math.fround(ru_PerlinNoise_noise2($cell, Math.fround(Math.fround(var$8) / 50.0), Math.fround(Math.fround(var$10) / 50.0)) * 25.0)));
    if ($ocean < 1.2999999523162842) {
        Math.fround(Math.fround(1.2999999523162842 - $ocean) * 20.0);
        $h = Math.fround(Math.fround($h + ru_PerlinNoise_noise2($cell, Math.fround(Math.fround(var$8) / 12.0), Math.fround(Math.fround(var$10) / 12.0))) + Math.fround(ru_PerlinNoise_noise2($cell, Math.fround(Math.fround(var$8) / 20.0), Math.fround(Math.fround(var$10) / 20.0)) * 2.0));
    }
    return Math.fround(Math.fround(55.0 + $h) + Math.fround($c * $river));
},
rbrc_RealisticBiomeCoastIce_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    let $cliff, $type, $k, var$18, $c, $b, var$21, var$22;
    $cliff = !(ru_CliffCalculator_calc($x, $y, $noise) > 1.399999976158142) ? 0 : 1;
    $type = 0;
    $k = 255;
    var$18 = (($y * 16 | 0) + $x | 0) * 256 | 0;
    $river = $i;
    $c = $j;
    while ($k > (-1)) {
        a: {
            $base = $blocks.data;
            $j = var$18 + $k | 0;
            $b = $base[$j];
            nmi_Blocks_$callClinit();
            if ($b === nmi_Blocks_air)
                $depth = (-1);
            else if ($b === nmi_Blocks_stone) {
                $depth = $depth + 1 | 0;
                if (!$cliff) {
                    if ($depth < 5) {
                        $i = $rt_compare($k, 61);
                        if ($i > 0) {
                            $base[$j] = nmi_Blocks_snow;
                            if ($depth)
                                break a;
                            if ($i <= 0)
                                break a;
                            if ($k >= 254)
                                break a;
                            ru_SnowheightCalculator_calc($x, $y, $k, $blocks, $metadata, $noise);
                            break a;
                        }
                    }
                    if ($depth < 3)
                        $base[$j] = nmi_Blocks_gravel;
                } else {
                    if (!$depth) {
                        var$21 = Math.fround(Math.fround($river) / 5.0);
                        var$22 = Math.fround(Math.fround($c) / 5.0);
                        $type = !(ru_PerlinNoise_noise2($perlin, var$21, var$22) > 0.0) ? 0 : 1;
                    }
                    if ($depth < 10)
                        $base[$j] = $type ? nmi_Blocks_ice : nmi_Blocks_packed_ice;
                }
            }
        }
        $k = $k + (-1) | 0;
    }
},
rbrc_RealisticBiomeCoastColdSlope = $rt_classWithoutFields(rbr_RealisticBiomeBase),
rbrc_RealisticBiomeCoastColdSlope__init_ = $this => {
    rbr_RealisticBiomeBase__init_0($this, 0, ra_RWGBiomes_baseColdPlains);
},
rbrc_RealisticBiomeCoastColdSlope__init_0 = () => {
    let var_0 = new rbrc_RealisticBiomeCoastColdSlope();
    rbrc_RealisticBiomeCoastColdSlope__init_(var_0);
    return var_0;
},
rbrc_RealisticBiomeCoastColdSlope_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    let var$8, $start, var$10, var$11, $c, $st;
    $river = $river > 0.5 ? 1.0 : Math.fround($river * 2.0);
    var$8 = $x;
    $start = Math.fround(Math.fround(var$8) / 90.0);
    var$10 = $y;
    $border = Math.fround(Math.fround(var$10) / 90.0);
    $cell = $perlin;
    $start = Math.fround(Math.fround(Math.fround(ru_PerlinNoise_noise2($cell, $start, $border) * 1.0) + Math.fround(ru_PerlinNoise_noise2($cell, Math.fround(Math.fround(var$8) / 40.0), Math.fround(Math.fround(var$10) / 40.0)) * 0.15000000596046448)) + Math.fround(ru_PerlinNoise_noise2($cell, Math.fround(Math.fround(var$8) / 9.0), Math.fround(Math.fround(var$10) / 9.0)) * 0.07000000029802322));
    var$11 = !($ocean < 1.0) ? 15.0 : Math.fround($ocean * 15.0);
    $c = 0.0;
    $st = $ocean + $start;
    if (Math.fround($st) > 0.800000011920929)
        $c = Math.fround((Math.fround($st) > 1.5 ? 0.699999988079071 : Math.fround(Math.fround($st) - 0.800000011920929)) * Math.fround(35.0 + Math.fround(ru_PerlinNoise_noise2($cell, Math.fround(Math.fround(var$8) / 50.0), Math.fround(Math.fround(var$10) / 50.0)) * 8.0)));
    if ($ocean < 1.600000023841858) {
        Math.fround(Math.fround(1.2000000476837158 - $ocean) * 20.0);
        var$11 = Math.fround(Math.fround(var$11 + ru_PerlinNoise_noise2($cell, Math.fround(Math.fround(var$8) / 12.0), Math.fround(Math.fround(var$10) / 12.0))) + Math.fround(ru_PerlinNoise_noise2($cell, Math.fround(Math.fround(var$8) / 20.0), Math.fround(Math.fround(var$10) / 20.0)) * 2.0));
    }
    return Math.fround(Math.fround(55.0 + var$11) + Math.fround($c * $river));
},
rbrc_RealisticBiomeCoastColdSlope_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    let $cliff, $gravel, $k, $b;
    $cliff = !(ru_CliffCalculator_calc($x, $y, $noise) > 0.5) ? 0 : 1;
    $gravel = 0;
    $k = 255;
    $j = (($y * 16 | 0) + $x | 0) * 256 | 0;
    while ($k > (-1)) {
        $metadata = $blocks.data;
        $x = $j + $k | 0;
        $b = $metadata[$x];
        nmi_Blocks_$callClinit();
        if ($b === nmi_Blocks_air)
            $depth = (-1);
        else {
            $world = nmi_Blocks_stone;
            if ($b === $world) {
                $depth = $depth + 1 | 0;
                if (!$cliff) {
                    if (!$depth) {
                        if ($k > 64)
                            $metadata[$x] = nmi_Blocks_grass;
                        else {
                            $metadata[$x] = nmi_Blocks_gravel;
                            $gravel = 1;
                        }
                    } else if ($depth < 4) {
                        if (!$gravel)
                            $metadata[$x] = nmi_Blocks_dirt;
                        else
                            $metadata[$x] = nmi_Blocks_gravel;
                    }
                } else if ($depth > (-1) && $depth < 2)
                    $metadata[$x] = aw_JavaRandom_nextInt($rand, 3) ? nmi_Blocks_stone : nmi_Blocks_cobblestone;
                else if ($depth < 10)
                    $metadata[$x] = $world;
            }
        }
        $k = $k + (-1) | 0;
    }
},
rbrc_RealisticBiomeCoastColdCliff = $rt_classWithoutFields(rbr_RealisticBiomeBase),
rbrc_RealisticBiomeCoastColdCliff__init_0 = $this => {
    rbr_RealisticBiomeBase__init_0($this, 0, ra_RWGBiomes_baseOceanTemperate);
},
rbrc_RealisticBiomeCoastColdCliff__init_ = () => {
    let var_0 = new rbrc_RealisticBiomeCoastColdCliff();
    rbrc_RealisticBiomeCoastColdCliff__init_0(var_0);
    return var_0;
},
rbrc_RealisticBiomeCoastColdCliff_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    let $h, $st;
    if (!($river > 0.5))
        Math.fround($river * 2.0);
    $h = !($ocean < 0.5) ? 7.0 : Math.fround($ocean * 14.0);
    if ($ocean < 1.899999976158142) {
        Math.fround(Math.fround(1.899999976158142 - $ocean) * 20.0);
        $border = $x;
        $st = Math.fround(Math.fround($border) / 12.0);
        $river = $y;
        $ocean = Math.fround(Math.fround($river) / 12.0);
        $cell = $perlin;
        $h = Math.fround(Math.fround($h + Math.fround(ru_PerlinNoise_noise2($cell, $st, $ocean) * 1.5)) + Math.fround(ru_PerlinNoise_noise2($cell, Math.fround(Math.fround($border) / 20.0), Math.fround(Math.fround($river) / 20.0)) * 3.0));
    }
    return Math.fround(55.0 + $h);
},
rbrc_RealisticBiomeCoastColdCliff_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    return;
},
rbrc_RealisticBiomeCoastDunes = $rt_classWithoutFields(rbr_RealisticBiomeBase),
rbrc_RealisticBiomeCoastDunes__init_0 = $this => {
    rbr_RealisticBiomeBase__init_0($this, 0, ra_RWGBiomes_baseOceanTemperate);
},
rbrc_RealisticBiomeCoastDunes__init_ = () => {
    let var_0 = new rbrc_RealisticBiomeCoastDunes();
    rbrc_RealisticBiomeCoastDunes__init_0(var_0);
    return var_0;
},
rbrc_RealisticBiomeCoastDunes_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    let $h, var$9, $st, var$11;
    if (!($river > 0.5))
        Math.fround($river * 2.0);
    $h = !($ocean < 0.5) ? 9.0 : Math.fround($ocean * 18.0);
    if ($ocean < 1.899999976158142) {
        Math.fround(Math.fround(1.899999976158142 - $ocean) * 20.0);
        $river = $x;
        var$9 = Math.fround(Math.fround($river) / 12.0);
        $st = $y;
        $border = Math.fround(Math.fround($st) / 12.0);
        var$11 = $perlin;
        $h = Math.fround(Math.fround($h + Math.fround(ru_PerlinNoise_noise2(var$11, var$9, $border) * 1.0)) + Math.fround(ru_PerlinNoise_noise2(var$11, Math.fround(Math.fround($river) / 23.0), Math.fround(Math.fround($st) / 23.0)) * 2.0));
    }
    if ($ocean > 1.0) {
        $st = $x;
        $border = Math.fround(Math.fround($st) / 15.0);
        var$9 = $y;
        $river = Math.fround(Math.fround(var$9) / 15.0);
        $perlin = $perlin;
        $border = ru_PerlinNoise_noise2($perlin, $border, $river);
        $ocean = $ocean - 1.0;
        $h = Math.fround(Math.fround(Math.fround($h + Math.fround(Math.fround($border * Math.fround($ocean)) * 8.0)) + Math.fround(Math.fround(ru_PerlinNoise_noise2($perlin, Math.fround(Math.fround($st) / 25.0), Math.fround(Math.fround(var$9) / 25.0)) * Math.fround($ocean)) * 13.0)) + Math.fround(Math.fround($ocean) * 9.0));
    }
    return Math.fround(55.0 + $h);
},
rbrc_RealisticBiomeCoastDunes_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    let $cliff, $sand, $k, $b;
    $cliff = ru_CliffCalculator_calc($x, $y, $noise);
    $sand = 0;
    $k = 255;
    $x = (($y * 16 | 0) + $x | 0) * 256 | 0;
    $j = $rt_compare_less($cliff, 1.2999999523162842);
    while ($k > (-1)) {
        $metadata = $blocks.data;
        $y = $x + $k | 0;
        $b = $metadata[$y];
        nmi_Blocks_$callClinit();
        if ($b === nmi_Blocks_air)
            $depth = (-1);
        else {
            $world = nmi_Blocks_stone;
            if ($b === $world) {
                $depth = $depth + 1 | 0;
                if ($j <= 0) {
                    if (!$depth) {
                        if ($k > 68)
                            $metadata[$y] = nmi_Blocks_grass;
                        else {
                            $metadata[$y] = nmi_Blocks_sand;
                            $sand = 1;
                        }
                    } else if ($depth < 5) {
                        if (!$sand)
                            $metadata[$y] = nmi_Blocks_dirt;
                        else if ($depth >= 4)
                            $metadata[$y] = nmi_Blocks_sandstone;
                        else
                            $metadata[$y] = nmi_Blocks_sand;
                    }
                } else if ($depth > (-1) && $depth < 2)
                    $metadata[$y] = aw_JavaRandom_nextInt($rand, 3) ? nmi_Blocks_stone : nmi_Blocks_cobblestone;
                else if ($depth < 10)
                    $metadata[$y] = $world;
            }
        }
        $k = $k + (-1) | 0;
    }
},
rbrc_RealisticBiomeCoastMangrove = $rt_classWithoutFields(rbr_RealisticBiomeBase),
rbrc_RealisticBiomeCoastMangrove__init_0 = $this => {
    rbr_RealisticBiomeBase__init_0($this, 0, ra_RWGBiomes_baseOceanOasis);
},
rbrc_RealisticBiomeCoastMangrove__init_ = () => {
    let var_0 = new rbrc_RealisticBiomeCoastMangrove();
    rbrc_RealisticBiomeCoastMangrove__init_0(var_0);
    return var_0;
},
rbrc_RealisticBiomeCoastMangrove_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    let $h, $st;
    if (!($river > 0.5))
        Math.fround($river * 2.0);
    $h = !($ocean < 0.5) ? 7.0 : Math.fround($ocean * 14.0);
    if ($ocean < 1.899999976158142) {
        Math.fround(Math.fround(1.899999976158142 - $ocean) * 20.0);
        $border = $x;
        $st = Math.fround(Math.fround($border) / 12.0);
        $river = $y;
        $ocean = Math.fround(Math.fround($river) / 12.0);
        $cell = $perlin;
        $h = Math.fround(Math.fround($h + Math.fround(ru_PerlinNoise_noise2($cell, $st, $ocean) * 1.5)) + Math.fround(ru_PerlinNoise_noise2($cell, Math.fround(Math.fround($border) / 20.0), Math.fround(Math.fround($river) / 20.0)) * 3.0));
    }
    return Math.fround(55.0 + $h);
},
rbrc_RealisticBiomeCoastMangrove_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    let $cliff, $sand, $k, $b;
    $cliff = !(ru_CliffCalculator_calc($x, $y, $noise) > 1.2999999523162842) ? 0 : 1;
    $sand = 0;
    $k = 255;
    $j = (($y * 16 | 0) + $x | 0) * 256 | 0;
    while ($k > (-1)) {
        $metadata = $blocks.data;
        $i = $j + $k | 0;
        $b = $metadata[$i];
        nmi_Blocks_$callClinit();
        if ($b === nmi_Blocks_air)
            $depth = (-1);
        else {
            $world = nmi_Blocks_stone;
            if ($b === $world) {
                $depth = $depth + 1 | 0;
                if (!$cliff) {
                    if (!$depth) {
                        if ($k > 67)
                            $metadata[$i] = nmi_Blocks_grass;
                        else {
                            $metadata[$i] = nmi_Blocks_sand;
                            $sand = 1;
                        }
                    } else if ($depth < 5) {
                        if (!$sand)
                            $metadata[$i] = nmi_Blocks_dirt;
                        else if ($depth >= 4)
                            $metadata[$i] = nmi_Blocks_sandstone;
                        else
                            $metadata[$i] = nmi_Blocks_sand;
                    }
                } else if ($depth > (-1) && $depth < 2)
                    $metadata[$i] = aw_JavaRandom_nextInt($rand, 3) ? nmi_Blocks_stone : nmi_Blocks_cobblestone;
                else if ($depth < 10)
                    $metadata[$i] = $world;
            }
        }
        $k = $k + (-1) | 0;
    }
},
rbrc_RealisticBiomeCoastOasis = $rt_classWithoutFields(rbr_RealisticBiomeBase),
rbrc_RealisticBiomeCoastOasis__init_0 = $this => {
    rbr_RealisticBiomeBase__init_0($this, 0, ra_RWGBiomes_baseRiverOasis);
},
rbrc_RealisticBiomeCoastOasis__init_ = () => {
    let var_0 = new rbrc_RealisticBiomeCoastOasis();
    rbrc_RealisticBiomeCoastOasis__init_0(var_0);
    return var_0;
},
rbrc_RealisticBiomeCoastOasis_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    let var$8, $start, var$10, var$11, $c, $st;
    $river = $river > 0.5 ? 1.0 : Math.fround($river * 2.0);
    var$8 = $x;
    $start = Math.fround(Math.fround(var$8) / 90.0);
    var$10 = $y;
    $border = Math.fround(Math.fround(var$10) / 90.0);
    $cell = $perlin;
    $start = Math.fround(Math.fround(Math.fround(ru_PerlinNoise_noise2($cell, $start, $border) * 1.0) + Math.fround(ru_PerlinNoise_noise2($cell, Math.fround(Math.fround(var$8) / 40.0), Math.fround(Math.fround(var$10) / 40.0)) * 0.15000000596046448)) + Math.fround(ru_PerlinNoise_noise2($cell, Math.fround(Math.fround(var$8) / 9.0), Math.fround(Math.fround(var$10) / 9.0)) * 0.07000000029802322));
    var$11 = !($ocean < 1.0) ? 10.0 : Math.fround($ocean * 10.0);
    $c = 0.0;
    $st = $ocean + $start;
    if (Math.fround($st) > 1.0)
        $c = Math.fround((Math.fround($st) > 1.2000000476837158 ? 0.20000000298023224 : Math.fround(Math.fround($st) - 1.0)) * Math.fround(100.0 + Math.fround(ru_PerlinNoise_noise2($cell, Math.fround(Math.fround(var$8) / 50.0), Math.fround(Math.fround(var$10) / 50.0)) * 55.0)));
    if ($ocean < 1.2000000476837158) {
        Math.fround(Math.fround(1.2000000476837158 - $ocean) * 20.0);
        var$11 = Math.fround(Math.fround(var$11 + ru_PerlinNoise_noise2($cell, Math.fround(Math.fround(var$8) / 12.0), Math.fround(Math.fround(var$10) / 12.0))) + Math.fround(ru_PerlinNoise_noise2($cell, Math.fround(Math.fround(var$8) / 20.0), Math.fround(Math.fround(var$10) / 20.0)) * 2.0));
    }
    return Math.fround(Math.fround(55.0 + var$11) + Math.fround($c * $river));
},
rbrc_RealisticBiomeCoastOasis_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    let $cliff, $k, $b;
    $cliff = !(ru_CliffCalculator_calc($x, $y, $noise) > 1.399999976158142) ? 0 : 1;
    $k = 255;
    $j = (($y * 16 | 0) + $x | 0) * 256 | 0;
    while ($k > (-1)) {
        $metadata = $blocks.data;
        $i = $j + $k | 0;
        $b = $metadata[$i];
        nmi_Blocks_$callClinit();
        if ($b === nmi_Blocks_air)
            $depth = (-1);
        else {
            $world = nmi_Blocks_stone;
            if ($b === $world) {
                $depth = $depth + 1 | 0;
                if ($cliff) {
                    if ($depth > (-1) && $depth < 2)
                        $metadata[$i] = aw_JavaRandom_nextInt($rand, 3) ? nmi_Blocks_stone : nmi_Blocks_cobblestone;
                    else if ($depth < 10)
                        $metadata[$i] = $world;
                } else if ($depth < 7 && $k < 65)
                    $metadata[$i] = nmi_Blocks_sand;
                else if (!$depth)
                    $metadata[$i] = nmi_Blocks_grass;
                else if ($depth < 4)
                    $metadata[$i] = nmi_Blocks_dirt;
            }
        }
        $k = $k + (-1) | 0;
    }
};
function rbro_RealisticBiomeIslandTropical() {
    rbr_RealisticBiomeBase.call(this);
    this.$surface37 = null;
}
let rbro_RealisticBiomeIslandTropical__init_0 = $this => {
    let var$1, var$2, var$3, var$4;
    rbr_RealisticBiomeBase__init_0($this, 0, ra_RWGBiomes_baseOceanWet);
    var$1 = new rs_SurfaceIslandMountainStone;
    nmi_Blocks_$callClinit();
    var$2 = nmi_Blocks_grass;
    var$3 = nmi_Blocks_dirt;
    var$4 = nmi_Blocks_sand;
    rs_SurfaceBase__init_(var$1, var$2, var$3);
    var$1.$sCliff3 = 1.5;
    var$1.$sHeight3 = 60.0;
    var$1.$sStrength3 = 65.0;
    var$1.$cCliff3 = 1.5;
    var$1.$beach0 = 67;
    var$1.$beachBlock1 = var$4;
    var$1.$min6 = 0.0;
    $this.$surface37 = var$1;
},
rbro_RealisticBiomeIslandTropical__init_ = () => {
    let var_0 = new rbro_RealisticBiomeIslandTropical();
    rbro_RealisticBiomeIslandTropical__init_0(var_0);
    return var_0;
},
rbro_RealisticBiomeIslandTropical_rMapGen = ($this, $blocks, $metadata, $world, $cmr, $mapRand, $baseX, $baseY, $chunkX, $chunkY, $perlin, $cell, $noise) => {
    let var$13, var$14, $river, var$16, var$17, var$18, var$19, var$20;
    if (!($baseX % 4 | 0) && !($baseY % 4 | 0) && !aw_JavaRandom_nextInt($mapRand, 6)) {
        var$13 = $baseX * 16 | 0;
        var$14 = $baseY * 16 | 0;
        $river = Math.fround(rw_ChunkManagerRealistic_getRiverStrength1($cmr, var$13, var$14) + 1.0);
        if ($river > 0.9800000190734863) {
            var$16 = (-2);
            while (var$16 <= 2) {
                var$17 = (-2);
                while (var$17 <= 2) {
                    var$18 = $cmr.$borderNoise.data;
                    var$19 = (rw_ChunkManagerRealistic_getBiomeDataAt($cmr, var$13 + (var$16 * 16 | 0) | 0, var$14 + (var$17 * 16 | 0) | 0)).$biomeID0;
                    var$18[var$19] = Math.fround(var$18[var$19] + 0.03999999910593033);
                    var$17 = var$17 + 1 | 0;
                }
                var$16 = var$16 + 1 | 0;
            }
            var$19 = 0;
            var$16 = 0;
            while (var$16 < 256) {
                var$18 = $cmr.$borderNoise.data;
                if (var$18[var$16] > 0.9800000190734863)
                    var$19 = 1;
                var$18[var$16] = 0.0;
                var$16 = var$16 + 1 | 0;
            }
            if (var$19 != 1 ? 0 : 1) {
                var$20 = rw_ChunkManagerRealistic_getTerrainOceanValue0($cmr, var$13, var$14);
                if ((rw_ChunkManagerRealistic_getBiomeDataAt($cmr, var$13, var$14)).$rNoise($cmr.$perlin, $cmr.$cell, var$13, var$14, var$20, 1.0, $river) > 110.0) {
                    aw_JavaRandom_setSeed($mapRand, Long_xor(Long_add(Long_mul(Long_fromInt($chunkX), Long_add(Long_mul(Long_div(aw_JavaRandom_nextLong($mapRand), Long_fromInt(2)), Long_fromInt(2)), Long_fromInt(1))), Long_mul(Long_fromInt($chunkY), Long_add(Long_mul(Long_div(aw_JavaRandom_nextLong($mapRand), Long_fromInt(2)), Long_fromInt(2)), Long_fromInt(1)))), $world.$seed1));
                    rm_MapVolcano_build($blocks, $metadata, $world, $mapRand, $baseX, $baseY, $chunkX, $chunkY, $perlin, $cell, $noise);
                }
            }
        }
    }
},
rbro_RealisticBiomeIslandTropical_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    let var$8, var$9, var$10, $st, $d2, var$13, var$14, var$15;
    var$8 = $x;
    var$9 = var$8 / 500.0;
    var$10 = $y;
    $st = Math.fround(ru_CellNoise_noise($cell, var$9, var$10 / 500.0, 1.0) * 42.0);
    $river = $x;
    $d2 = Math.fround(Math.fround($river) / 30.0);
    var$13 = $y;
    var$14 = Math.fround(Math.fround(var$13) / 30.0);
    var$15 = $perlin;
    $st = Math.fround(15.0 - Math.fround($st + Math.fround(ru_PerlinNoise_noise2(var$15, $d2, var$14) * 2.0)));
    if ($st < 0.0)
        $st = 0.0;
    if ($st < 0.0)
        $st = 0.0;
    $ocean = $st * 0.4000000059604645;
    var$14 = Math.fround($st + Math.fround(Math.fround($ocean) * Math.fround(Math.fround($ocean) * 2.0)));
    if (var$14 > 10.0) {
        $ocean = var$14 - 10.0;
        $d2 = Math.fround(Math.fround($ocean) / 1.5) > 30.0 ? 30.0 : Math.fround(Math.fround($ocean) / 1.5);
        var$14 = Math.fround(var$14 + Math.fround(ru_CellNoise_noise($cell, var$8 / 25.0, var$10 / 25.0, 1.0) * $d2));
    }
    return Math.fround(55.0 + Math.fround(Math.fround(Math.fround(var$14 + Math.fround(ru_PerlinNoise_noise2(var$15, Math.fround(Math.fround($river) / 18.0), Math.fround(Math.fround(var$13) / 18.0)) * 3.0)) + Math.fround(ru_PerlinNoise_noise2(var$15, Math.fround(Math.fround($river) / 8.0), Math.fround(Math.fround(var$13) / 8.0)) * 2.0)) * $border));
},
rbro_RealisticBiomeIslandTropical_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    rs_SurfaceIslandMountainStone_paintTerrain($this.$surface37, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
};
function gtmh_TLongObjectHashMap() {
    jl_Object.call(this);
    this.$map2 = null;
}
let gtmh_TLongObjectHashMap__init_0 = $this => {
    $this.$map2 = ju_HashMap__init_();
},
gtmh_TLongObjectHashMap__init_ = () => {
    let var_0 = new gtmh_TLongObjectHashMap();
    gtmh_TLongObjectHashMap__init_0(var_0);
    return var_0;
},
gtmh_TLongObjectHashMap_get = ($this, $key) => {
    let var$2, var$3, var$4;
    var$2 = $this.$map2;
    var$3 = jl_Long_valueOf($key);
    var$4 = null;
    return ju_Map_getOrDefault(var$2, var$3, var$4);
},
gtmh_TLongObjectHashMap_put = ($this, $key, $value) => {
    return ju_HashMap_put($this.$map2, jl_Long_valueOf($key), $value);
},
gtmh_TLongObjectHashMap_size = $this => {
    return $this.$map2.$elementCount;
},
gtmh_TLongObjectHashMap_clear = $this => {
    ju_HashMap_clear($this.$map2);
};
function ru_PoissonPointNoise$1() {
    ju_LinkedHashMap.call(this);
    this.$this$013 = null;
}
let ru_PoissonPointNoise$1_removeEldestEntry = ($this, $eldest) => {
    return $this.$elementCount <= 128 ? 0 : 1;
},
jl_CloneNotSupportedException = $rt_classWithoutFields(jl_Exception),
jl_NumberFormatException = $rt_classWithoutFields(jl_IllegalArgumentException),
jl_IndexOutOfBoundsException = $rt_classWithoutFields(jl_RuntimeException);
function aw_MapBlendPlan() {
    let a = this; jl_Object.call(a);
    a.$huge0 = null;
    a.$small1 = null;
}
let aw_MapBlendPlan_PLANS = null,
aw_MapBlendPlan_$callClinit = () => {
    aw_MapBlendPlan_$callClinit = $rt_eraseClinit(aw_MapBlendPlan);
    aw_MapBlendPlan__clinit_();
},
aw_MapBlendPlan_get = ($stride, $x, $z) => {
    aw_MapBlendPlan_$callClinit();
    return aw_MapBlendPlan_PLANS.data[$stride].data[$rt_imul($x, $stride) + $z | 0];
},
aw_MapBlendPlan_huge = ($this, $x, $z) => {
    let $i, var$4, var$5;
    $i = ($x * 9 | 0) + $z | 0;
    var$4 = $this.$huge0.data;
    if (var$4[$i])
        return;
    var$4[$i] = 1;
    if ($x & 1) {
        var$5 = $x - 1 | 0;
        $i = $z - 1 | 0;
        aw_MapBlendPlan_huge($this, var$5, $i);
        $x = $x + 1 | 0;
        aw_MapBlendPlan_huge($this, $x, $i);
        $z = $z + 1 | 0;
        aw_MapBlendPlan_huge($this, var$5, $z);
        aw_MapBlendPlan_huge($this, $x, $z);
    }
},
aw_MapBlendPlan_small = ($this, $x, $z) => {
    let $i, var$4, $b, $a;
    $i = ($x * 25 | 0) + $z | 0;
    var$4 = $this.$small1.data;
    if (var$4[$i])
        return;
    var$4[$i] = 1;
    $b = $x % 4 | 0;
    if (!$b && !($z % 4 | 0)) {
        $a = $x / 4 | 0;
        $b = $z / 4 | 0;
        if (($a & 1) == ($b & 1))
            aw_MapBlendPlan_huge($this, $a + 1 | 0, $b + 1 | 0);
        else {
            $x = $b + 1 | 0;
            aw_MapBlendPlan_huge($this, $a, $x);
            $z = $a + 1 | 0;
            aw_MapBlendPlan_huge($this, $z, $b);
            aw_MapBlendPlan_huge($this, $z, $b + 2 | 0);
            aw_MapBlendPlan_huge($this, $a + 2 | 0, $x);
        }
    } else {
        $a = $x & 1;
        if (!$a && !($z & 1)) {
            if ($b == 2 && ($z % 4 | 0) == 2) {
                $a = $x - 2 | 0;
                $b = $z - 2 | 0;
                aw_MapBlendPlan_small($this, $a, $b);
                $x = $x + 2 | 0;
                aw_MapBlendPlan_small($this, $x, $b);
                $z = $z + 2 | 0;
                aw_MapBlendPlan_small($this, $a, $z);
                aw_MapBlendPlan_small($this, $x, $z);
            } else {
                aw_MapBlendPlan_small($this, $x - 2 | 0, $z);
                aw_MapBlendPlan_small($this, $x, $z - 2 | 0);
                aw_MapBlendPlan_small($this, $x, $z + 2 | 0);
                aw_MapBlendPlan_small($this, $x + 2 | 0, $z);
            }
        } else if ($a && $z & 1) {
            $a = $x - 1 | 0;
            $b = $z - 1 | 0;
            aw_MapBlendPlan_small($this, $a, $b);
            $x = $x + 1 | 0;
            aw_MapBlendPlan_small($this, $x, $b);
            $z = $z + 1 | 0;
            aw_MapBlendPlan_small($this, $a, $z);
            aw_MapBlendPlan_small($this, $x, $z);
        } else {
            aw_MapBlendPlan_small($this, $x - 1 | 0, $z);
            aw_MapBlendPlan_small($this, $x, $z - 1 | 0);
            aw_MapBlendPlan_small($this, $x, $z + 1 | 0);
            aw_MapBlendPlan_small($this, $x + 1 | 0, $z);
        }
    }
},
aw_MapBlendPlan__clinit_ = () => {
    let $stride, $x, $z, var$4, var$5, var$6, var$7, var$8;
    aw_MapBlendPlan_PLANS = $rt_createArray($rt_arraycls(aw_MapBlendPlan), 17);
    $stride = 1;
    while ($stride <= 16) {
        aw_MapBlendPlan_PLANS.data[$stride] = $rt_createArray(aw_MapBlendPlan, $rt_imul($stride, $stride));
        $x = 0;
        while ($x < $stride) {
            $z = 0;
            while ($z < $stride) {
                var$4 = aw_MapBlendPlan_PLANS.data[$stride];
                var$5 = $rt_imul($x, $stride) + $z | 0;
                var$6 = new aw_MapBlendPlan;
                aw_MapBlendPlan_$callClinit();
                var$6.$huge0 = $rt_createBooleanArray(81);
                var$6.$small1 = $rt_createBooleanArray(625);
                aw_MapBlendPlan_huge(var$6, 4, 4);
                var$7 = $x;
                while (var$7 < 16) {
                    var$8 = $z;
                    while (var$8 < 16) {
                        aw_MapBlendPlan_small(var$6, var$7 + 4 | 0, var$8 + 4 | 0);
                        var$8 = var$8 + $stride | 0;
                    }
                    var$7 = var$7 + $stride | 0;
                }
                var$4.data[var$5] = var$6;
                $z = $z + 1 | 0;
            }
            $x = $x + 1 | 0;
        }
        $stride = $stride * 2 | 0;
    }
};
function ju_HashSet() {
    ju_AbstractSet.call(this);
    this.$backingMap = null;
}
let ju_HashSet__init_0 = $this => {
    $this.$backingMap = ju_HashMap__init_();
},
ju_HashSet__init_ = () => {
    let var_0 = new ju_HashSet();
    ju_HashSet__init_0(var_0);
    return var_0;
},
ju_HashSet_add = ($this, $object) => {
    return ju_HashMap_put($this.$backingMap, $object, $this) !== null ? 0 : 1;
},
ju_HashSet_size = $this => {
    return $this.$backingMap.$elementCount;
};
function rbro_RealisticBiomeIslandVolcano() {
    rbr_RealisticBiomeBase.call(this);
    this.$surface34 = null;
}
let rbro_RealisticBiomeIslandVolcano__init_0 = ($this, $biome, $ash, $ashStone) => {
    rbr_RealisticBiomeBase_$callClinit();
    rbr_RealisticBiomeBase__init_($this, 0, $biome, rbr_RealisticBiomeBase_coastDunes, ra_RWGBiomes_baseRiverHot);
    $biome = new rs_SurfaceVolcanoAsh;
    rs_SurfaceBase__init_($biome, $ash, $ashStone);
    $this.$surface34 = $biome;
},
rbro_RealisticBiomeIslandVolcano__init_ = (var_0, var_1, var_2) => {
    let var_3 = new rbro_RealisticBiomeIslandVolcano();
    rbro_RealisticBiomeIslandVolcano__init_0(var_3, var_0, var_1, var_2);
    return var_3;
},
rbro_RealisticBiomeIslandVolcano_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return rbro_RealisticBiomeIslandVolcano_rNoiseAt($this, $perlin, Math.fround($x), Math.fround($y), 61.0, 61.0);
},
rbro_RealisticBiomeIslandVolcano_rNoiseAt = ($this, $perlin, $localX, $localZ, $baseHeight, $underlyingHeight) => {
    let var$6, var$7, $distance, $slope, $footBlend, var$11, $localBaseHeight, $structureStrength, $rimHeightOffset, $height, $rim, $volcanoHeight, $underlyingInfluence;
    var$6 = $localX;
    var$6 = var$6 * var$6;
    var$7 = $localZ;
    $distance = Math.fround(jl_Math_sqrt(var$6 + var$7 * var$7));
    $slope = Math.fround($localX / 18.0);
    $footBlend = Math.fround($localZ / 18.0);
    var$11 = $perlin;
    $distance = Math.fround($distance + Math.fround(ru_PerlinNoise_noise2(var$11, $slope, $footBlend) * 3.0));
    $slope = $distance - 44.0;
    $footBlend = rbro_RealisticBiomeIslandVolcano_smoothstep(Math.fround(Math.fround($slope) / 86.0));
    $localBaseHeight = Math.fround($baseHeight + Math.fround(Math.fround($underlyingHeight - $baseHeight) * $footBlend));
    $structureStrength = Math.fround(1.0 - $footBlend);
    $rimHeightOffset = rbro_RealisticBiomeIslandVolcano_getRimHeightOffset($baseHeight);
    if ($distance < 26.0)
        $height = Math.fround(Math.fround($localBaseHeight + 4.0) + Math.fround(ru_PerlinNoise_noise2(var$11, Math.fround($localX / 9.0), Math.fround($localZ / 9.0)) * 1.5));
    else if (!($distance < 44.0))
        $height = Math.fround($localBaseHeight + Math.fround(jl_Math_max(0.0, Math.fround(1.0 - Math.fround(Math.fround($slope) / 86.0))) * $rimHeightOffset));
    else {
        $rim = Math.fround(Math.fround($distance - 26.0) / 18.0);
        $height = Math.fround(Math.fround($localBaseHeight + 4.0) + Math.fround($rim * Math.fround($rimHeightOffset - 4.0)));
    }
    $volcanoHeight = Math.fround($height + Math.fround(Math.fround(ru_PerlinNoise_noise2(var$11, Math.fround($localX / 24.0), Math.fround($localZ / 24.0)) * 2.0) * $structureStrength));
    $underlyingInfluence = rbro_RealisticBiomeIslandVolcano_smoothstep(Math.fround(Math.fround($distance - 37.5) / 32.5));
    return Math.fround($volcanoHeight + Math.fround(jl_Math_max(0.0, Math.fround($underlyingHeight - $volcanoHeight)) * $underlyingInfluence));
},
rbro_RealisticBiomeIslandVolcano_getRimHeightOffset = $baseHeight => {
    return jl_Math_max(40.0, jl_Math_min0(60.0, Math.fround(44.0 + Math.fround(Math.fround($baseHeight - 63.0) * 0.20000000298023224))));
},
rbro_RealisticBiomeIslandVolcano_isInsideLavaFill = ($this, $perlin, $localX, $localZ) => {
    let var$4, var$5, $distance, var$7;
    var$4 = $localX;
    var$4 = var$4 * var$4;
    var$5 = $localZ;
    $distance = Math.fround(jl_Math_sqrt(var$4 + var$5 * var$5));
    var$7 = Math.fround($localX / 18.0);
    $localX = Math.fround($localZ / 18.0);
    return !(Math.fround($distance + Math.fround(ru_PerlinNoise_noise2($perlin, var$7, $localX) * 3.0)) < 37.5) ? 0 : 1;
},
rbro_RealisticBiomeIslandVolcano_smoothstep = $value => {
    $value = jl_Math_max(0.0, jl_Math_min0(1.0, $value));
    return Math.fround(Math.fround($value * $value) * Math.fround(3.0 - Math.fround(2.0 * $value)));
},
rbro_RealisticBiomeIslandVolcano_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    rbro_RealisticBiomeIslandVolcano_rReplaceAt($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base, Math.fround($i), Math.fround($j), 61.0, 61.0, 6);
},
rbro_RealisticBiomeIslandVolcano_rReplaceAt = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base, $localX, $localZ, $baseHeight, $underlyingHeight, $surfaceDepth) => {
    let $column, var$21, var$22, $distance, $surfaceLevel, $lavaLevel, $level;
    $cell = $this.$surface34;
    $column = (($y * 16 | 0) + $x | 0) * 256 | 0;
    $i = 0;
    $j = 255;
    while ($j >= 0) {
        $noise = $blocks.data;
        $x = $column + $j | 0;
        $world = $noise[$x];
        nmi_Blocks_$callClinit();
        if ($world === nmi_Blocks_air) {
            $depth = (-1);
            $i = 0;
        } else if ($world === nmi_Blocks_stone) {
            $depth = $depth + 1 | 0;
            if (!$depth) {
                $i = $j < 61 ? 0 : 1;
                if ($i) {
                    $base = $metadata.data;
                    $noise[$x] = $cell.$topBlock0;
                    $base[$x] = 0;
                }
            } else if ($i && $depth < 6 && $depth < $surfaceDepth) {
                $world = $depth >= 2 ? $cell.$fillerBlock0 : $cell.$topBlock0;
                $base = $metadata.data;
                $noise[$x] = $world;
                $base[$x] = 0;
            }
        }
        $j = $j + (-1) | 0;
    }
    var$21 = $localX;
    var$21 = var$21 * var$21;
    var$22 = $localZ;
    $distance = Math.fround(jl_Math_sqrt(var$21 + var$22 * var$22));
    $localX = Math.fround($localX / 18.0);
    $river = Math.fround($localZ / 18.0);
    if (Math.fround($distance + Math.fround(ru_PerlinNoise_noise2($perlin, $localX, $river) * 3.0)) >= 37.5)
        return;
    $surfaceLevel = 255;
    while ($surfaceLevel > 1) {
        $world = $blocks.data[$column + $surfaceLevel | 0];
        nmi_Blocks_$callClinit();
        if (!($world !== nmi_Blocks_air && $world !== nmi_Blocks_water && $world !== nmi_Blocks_flowing_water && $world !== nmi_Blocks_lava && $world !== nmi_Blocks_flowing_lava ? 0 : 1))
            break;
        $surfaceLevel = $surfaceLevel + (-1) | 0;
    }
    $lavaLevel = jl_Math_min(254, jl_Math_round(Math.fround($baseHeight + 18.0)));
    if ($surfaceLevel >= $lavaLevel)
        return;
    $blocks = $blocks.data;
    $metadata = $metadata.data;
    $i = $column + $surfaceLevel | 0;
    nmi_Blocks_$callClinit();
    $blocks[$i] = nmi_Blocks_obsidian;
    $metadata[$i] = 0;
    $level = $surfaceLevel + 1 | 0;
    while ($level <= $lavaLevel) {
        $i = $column + $level | 0;
        $blocks[$i] = nmi_Blocks_lava;
        $metadata[$i] = 0;
        $level = $level + 1 | 0;
    }
},
rbro_RealisticBiomeIslandVolcano_generateMagmaChamber = ($this, $blocks, $metadata, $chunkX, $chunkZ, $chunkManager) => {
    let $localX, var$7, $worldX, $localZ, $worldZ, $coordinates, $volcanoX, $volcanoZ, $horizontalDistanceSquared, $craterFloor, $level, $outerDistance, var$18, var$19, var$20, $verticalDistance, var$22, $insideChamber, $insideChamberShell, $aboveChamberCentre, $insideVent, $insideVentShell, $index, var$29, var$30, var$31;
    $localX = 0;
    $chunkX = $chunkX * 16 | 0;
    var$7 = $chunkZ * 16 | 0;
    while ($localX < 16) {
        $worldX = $chunkX + $localX | 0;
        $localZ = 0;
        while ($localZ < 16) {
            a: {
                $worldZ = var$7 + $localZ | 0;
                $coordinates = rw_ChunkManagerRealistic_getVolcanoCoordinates($chunkManager, $worldX, $worldZ);
                if (Long_ne($coordinates, (-9223372036854775808n))) {
                    $volcanoX = ru_ContinentalNoise_unpackVolcanoX($coordinates);
                    $volcanoZ = ru_ContinentalNoise_unpackVolcanoY($coordinates);
                    $horizontalDistanceSquared = Math.fround(Math.fround($volcanoX * $volcanoX) + Math.fround($volcanoZ * $volcanoZ));
                    $craterFloor = jl_Math_min(254, jl_Math_round(Math.fround(rw_ChunkManagerRealistic_getVolcanoBaseHeight($chunkManager, $worldX, $worldZ) + 4.0)));
                    $level = jl_Math_max0(5, 5);
                    $outerDistance = $horizontalDistanceSquared;
                    var$18 = $outerDistance / 2401.0;
                    var$19 = $outerDistance / 2116.0;
                    var$20 = $rt_compare($horizontalDistanceSquared, 100.0);
                    $worldZ = $rt_compare($horizontalDistanceSquared, 25.0);
                    while (true) {
                        if ($level > $craterFloor)
                            break a;
                        $verticalDistance = $level - 18 | 0;
                        var$22 = $rt_imul($verticalDistance, $verticalDistance);
                        $outerDistance = var$18 + var$22 / 169.0;
                        $insideChamber = !(var$19 + var$22 / 100.0 <= 1.0) ? 0 : 1;
                        $insideChamberShell = !($outerDistance <= 1.0) ? 0 : 1;
                        $aboveChamberCentre = $level < 18 ? 0 : 1;
                        $insideVent = $aboveChamberCentre && $worldZ <= 0 ? 1 : 0;
                        $insideVentShell = $aboveChamberCentre && var$20 <= 0 ? 1 : 0;
                        if (!(!$insideChamber && !$insideChamberShell && !$insideVent && !$insideVentShell)) {
                            $index = ((($localX * 16 | 0) + $localZ | 0) * 256 | 0) + $level | 0;
                            if (!$insideChamber && !$insideVent) {
                                nmi_Blocks_$callClinit();
                                var$29 = nmi_Blocks_obsidian;
                            } else {
                                nmi_Blocks_$callClinit();
                                var$29 = nmi_Blocks_lava;
                            }
                            var$30 = $blocks.data;
                            var$31 = $metadata.data;
                            var$30[$index] = var$29;
                            var$31[$index] = 0;
                        }
                        $level = $level + 1 | 0;
                    }
                }
            }
            $localZ = $localZ + 1 | 0;
        }
        $localX = $localX + 1 | 0;
    }
},
aw_MapBiomeSafety = $rt_classWithoutFields(),
aw_MapBiomeSafety_canSampleDunes = $biome => {
    let $surfaces, var$3, $i;
    if (!($biome instanceof rbrs_RealisticBiomeDuneValleyForest) && !($biome instanceof rbrs_RealisticBiomeSavannaDunes)) {
        if (!($biome instanceof rs_RealisticBiomeSupport))
            return 0;
        $surfaces = $biome.$surfaces0.data;
        var$3 = $surfaces.length;
        if (var$3 && $surfaces[0] instanceof rs_SurfaceDuneValley) {
            $i = 1;
            while ($i < var$3) {
                if (!($surfaces[$i] instanceof rsr_SurfaceRiverOasis))
                    return 0;
                $i = $i + 1 | 0;
            }
            return 1;
        }
        return 0;
    }
    return 1;
},
aw_MapBiomeSafety_canSkipSurface = $biome => {
    let var$2, var$3, var$4;
    if ($biome !== null && !($biome instanceof rbro_RealisticBiomeIslandVolcano) && !($biome instanceof rbrs_RealisticBiomeDuneValleyForest) && !($biome instanceof rbrs_RealisticBiomeSavannaDunes)) {
        a: {
            if ($biome instanceof rs_RealisticBiomeSupport) {
                var$2 = $biome.$surfaces0.data;
                var$3 = var$2.length;
                var$4 = 0;
                while (true) {
                    if (var$4 >= var$3)
                        break a;
                    if (var$2[var$4] instanceof rs_SurfaceDuneValley)
                        return 0;
                    var$4 = var$4 + 1 | 0;
                }
            }
        }
        return 1;
    }
    return 0;
};
function aw_GpuBlendBatch$Job() {
    let a = this; jl_Object.call(a);
    a.$x2 = 0;
    a.$z2 = 0;
    a.$ids0 = null;
    a.$samples = null;
}
let aw_GpuBlendBatch$Job__init_ = ($this, $x0) => {
    return;
},
aw_GpuBlendBatch$Job__init_0 = var_0 => {
    let var_1 = new aw_GpuBlendBatch$Job();
    aw_GpuBlendBatch$Job__init_(var_1, var_0);
    return var_1;
};
function jl_Enum() {
    let a = this; jl_Object.call(a);
    a.$name1 = null;
    a.$ordinal0 = 0;
}
let jl_Enum__init_ = ($this, $name, $ordinal) => {
    $this.$name1 = $name;
    $this.$ordinal0 = $ordinal;
},
jl_Enum_ordinal = $this => {
    return $this.$ordinal0;
},
rs_RiverJunctionLandmark$Centerpiece = $rt_classWithoutFields(jl_Enum),
rs_RiverJunctionLandmark$Centerpiece_NONE = null,
rs_RiverJunctionLandmark$Centerpiece_PUZZLE = null,
rs_RiverJunctionLandmark$Centerpiece_LIT_PORTAL = null,
rs_RiverJunctionLandmark$Centerpiece_UNLIT_PORTAL = null,
rs_RiverJunctionLandmark$Centerpiece_$VALUES = null,
rs_RiverJunctionLandmark$Centerpiece_$callClinit = () => {
    rs_RiverJunctionLandmark$Centerpiece_$callClinit = $rt_eraseClinit(rs_RiverJunctionLandmark$Centerpiece);
    rs_RiverJunctionLandmark$Centerpiece__clinit_();
},
rs_RiverJunctionLandmark$Centerpiece__init_0 = ($this, var$1, var$2) => {
    rs_RiverJunctionLandmark$Centerpiece_$callClinit();
    jl_Enum__init_($this, var$1, var$2);
},
rs_RiverJunctionLandmark$Centerpiece__init_ = (var_0, var_1) => {
    let var_2 = new rs_RiverJunctionLandmark$Centerpiece();
    rs_RiverJunctionLandmark$Centerpiece__init_0(var_2, var_0, var_1);
    return var_2;
},
rs_RiverJunctionLandmark$Centerpiece__clinit_ = () => {
    let var$1, var$2, var$3;
    rs_RiverJunctionLandmark$Centerpiece_NONE = rs_RiverJunctionLandmark$Centerpiece__init_($rt_s(138), 0);
    rs_RiverJunctionLandmark$Centerpiece_PUZZLE = rs_RiverJunctionLandmark$Centerpiece__init_($rt_s(139), 1);
    rs_RiverJunctionLandmark$Centerpiece_LIT_PORTAL = rs_RiverJunctionLandmark$Centerpiece__init_($rt_s(140), 2);
    var$1 = rs_RiverJunctionLandmark$Centerpiece__init_($rt_s(141), 3);
    rs_RiverJunctionLandmark$Centerpiece_UNLIT_PORTAL = var$1;
    var$2 = $rt_createArray(rs_RiverJunctionLandmark$Centerpiece, 4);
    var$3 = var$2.data;
    var$3[0] = rs_RiverJunctionLandmark$Centerpiece_NONE;
    var$3[1] = rs_RiverJunctionLandmark$Centerpiece_PUZZLE;
    var$3[2] = rs_RiverJunctionLandmark$Centerpiece_LIT_PORTAL;
    var$3[3] = var$1;
    rs_RiverJunctionLandmark$Centerpiece_$VALUES = var$2;
},
aw_BlendCache$1 = $rt_classWithoutFields(ju_LinkedHashMap),
aw_BlendCache$1_removeEldestEntry = ($this, $e) => {
    return $this.$elementCount <= 256 ? 0 : 1;
};
function aw_BlendWeights$Entry() {
    let a = this; jl_Object.call(a);
    a.$ids1 = null;
    a.$weights = null;
}
let aw_BlendWeights$Entry__init_0 = ($this, $ids, $weights) => {
    $this.$ids1 = $ids;
    $this.$weights = $weights;
},
aw_BlendWeights$Entry__init_ = (var_0, var_1) => {
    let var_2 = new aw_BlendWeights$Entry();
    aw_BlendWeights$Entry__init_0(var_2, var_0, var_1);
    return var_2;
},
rc_ClimateBandConfig = $rt_classWithoutFields(),
rc_ClimateBandConfig_enabled = 0,
rc_ClimateBandConfig_snowWidth = 0.0,
rc_ClimateBandConfig_coldWidth = 0.0,
rc_ClimateBandConfig_hotWidth = 0.0,
rc_ClimateBandConfig_humidityWidth = 0.0,
rc_ClimateBandConfig_blendWidth = 0.0,
rc_ClimateBandConfig_warpStrength = 0.0,
rc_ClimateBandConfig_driftStrength = 0.0,
rc_ClimateBandConfig_driftScale = 0.0,
rc_ClimateBandConfig_$callClinit = () => {
    rc_ClimateBandConfig_$callClinit = $rt_eraseClinit(rc_ClimateBandConfig);
    rc_ClimateBandConfig__clinit_();
},
rc_ClimateBandConfig__clinit_ = () => {
    rc_ClimateBandConfig_enabled = 0;
    rc_ClimateBandConfig_snowWidth = 6000.0;
    rc_ClimateBandConfig_coldWidth = 6000.0;
    rc_ClimateBandConfig_hotWidth = 12000.0;
    rc_ClimateBandConfig_humidityWidth = 6000.0;
    rc_ClimateBandConfig_blendWidth = 4000.0;
    rc_ClimateBandConfig_warpStrength = 1500.0;
    rc_ClimateBandConfig_driftStrength = 6000.0;
    rc_ClimateBandConfig_driftScale = 16000.0;
},
ru_NoiseSelector = $rt_classWithoutFields(),
ru_NoiseSelector_createNoiseGenerator = $seed => {
    return ru_PerlinNoise__init_($seed);
};
function ru_CellNoise() {
    let a = this; jl_Object.call(a);
    a.$useDistance = 0;
    a.$seed = Long_ZERO;
    a.$seedOffset = Long_ZERO;
    a.$distanceMethod = 0;
}
let ru_CellNoise__init_0 = ($this, $seed, $distanceMethod) => {
    $this.$useDistance = 0;
    $this.$seed = $seed;
    $this.$seedOffset = aw_JavaRandom_nextLong(aw_JavaRandom__init_($seed));
    $this.$distanceMethod = $distanceMethod;
},
ru_CellNoise__init_ = (var_0, var_1) => {
    let var_2 = new ru_CellNoise();
    ru_CellNoise__init_0(var_2, var_0, var_1);
    return var_2;
},
ru_CellNoise_getDistance2D = ($this, $xDist, $zDist) => {
    switch ($this.$distanceMethod) {
        case 0:
            return jl_Math_sqrt($xDist * $xDist + $zDist * $zDist) / 1.4142135623730951;
        case 1:
            break;
        default:
            return NaN;
    }
    return $xDist + $zDist;
},
ru_CellNoise_setUseDistance = ($this, $useDistance) => {
    $this.$useDistance = $useDistance;
},
ru_CellNoise_noise = ($this, $x, $z, $frequency) => {
    let $xInt, $zInt, $minDist, $xCandidate, $zCandidate, $zCur, $xCur, $xPos, $zPos, $xDist, $zDist, $dist;
    $x = $x * $frequency;
    $z = $z * $frequency;
    $xInt = $x > 0.0 ? $x | 0 : ($x | 0) - 1 | 0;
    $zInt = $z > 0.0 ? $z | 0 : ($z | 0) - 1 | 0;
    $minDist = 3.2E7;
    $xCandidate = 0.0;
    $zCandidate = 0.0;
    $zCur = $zInt - 2 | 0;
    while ($zCur <= ($zInt + 2 | 0)) {
        $xCur = $xInt - 2 | 0;
        while ($xCur <= ($xInt + 2 | 0)) {
            $xPos = $xCur + ru_CellNoise_valueNoise2D($xCur, $zCur, $this.$seed);
            $zPos = $zCur + ru_CellNoise_valueNoise2D($xCur, $zCur, $this.$seedOffset);
            $xDist = $xPos - $x;
            $zDist = $zPos - $z;
            $dist = $xDist * $xDist + $zDist * $zDist;
            if ($dist < $minDist) {
                $minDist = $dist;
                $xCandidate = $xPos;
                $zCandidate = $zPos;
            }
            $xCur = $xCur + 1 | 0;
        }
        $zCur = $zCur + 1 | 0;
    }
    if ($this.$useDistance)
        return Math.fround(ru_CellNoise_getDistance2D($this, $xCandidate - $x, $zCandidate - $z));
    return Math.fround(ru_CellNoise_valueNoise2D(jl_Math_floor($xCandidate) | 0, jl_Math_floor($zCandidate) | 0, $this.$seed));
},
ru_CellNoise_sampleTwo2D = ($this, $x, $z, $frequency, $output) => {
    let var$5, $xInt, $zInt, $firstDistanceSquared, $secondDistanceSquared, $firstValue, $secondValue, $zCur, $xCur, $xPos, $zPos, $xDistance, $zDistance, $distanceSquared, $value;
    $x = $x * $frequency;
    var$5 = $z * $frequency;
    $xInt = $x > 0.0 ? $x | 0 : ($x | 0) - 1 | 0;
    $zInt = var$5 > 0.0 ? var$5 | 0 : (var$5 | 0) - 1 | 0;
    $firstDistanceSquared = Infinity;
    $secondDistanceSquared = Infinity;
    $firstValue = 0.0;
    $secondValue = 0.0;
    $zCur = $zInt - 2 | 0;
    while ($zCur <= ($zInt + 2 | 0)) {
        $xCur = $xInt - 2 | 0;
        while ($xCur <= ($xInt + 2 | 0)) {
            $xPos = $xCur + ru_CellNoise_valueNoise2D($xCur, $zCur, $this.$seed);
            $zPos = $zCur + ru_CellNoise_valueNoise2D($xCur, $zCur, $this.$seedOffset);
            $xDistance = $xPos - $x;
            $zDistance = $zPos - var$5;
            $distanceSquared = $xDistance * $xDistance + $zDistance * $zDistance;
            $value = ru_CellNoise_valueNoise2D(jl_Math_floor($xPos) | 0, jl_Math_floor($zPos) | 0, $this.$seed);
            if (!($distanceSquared < $firstDistanceSquared)) {
                if (!($distanceSquared < $secondDistanceSquared)) {
                    $distanceSquared = $firstDistanceSquared;
                    $value = $firstValue;
                    $firstDistanceSquared = $secondDistanceSquared;
                    $firstValue = $secondValue;
                } else {
                    $z = $firstDistanceSquared;
                    $frequency = $firstValue;
                    $firstDistanceSquared = $distanceSquared;
                    $firstValue = $value;
                    $distanceSquared = $z;
                    $value = $frequency;
                }
            }
            $xCur = $xCur + 1 | 0;
            $secondDistanceSquared = $firstDistanceSquared;
            $secondValue = $firstValue;
            $firstDistanceSquared = $distanceSquared;
            $firstValue = $value;
        }
        $zCur = $zCur + 1 | 0;
    }
    $output = $output.data;
    $output[0] = jl_Math_sqrt($firstDistanceSquared);
    $output[1] = $firstValue;
    $output[2] = jl_Math_sqrt($secondDistanceSquared);
    $output[3] = $secondValue;
},
ru_CellNoise_border = ($this, $x, $z, $width, $depth) => {
    let $c, var$6, $xInt, $zInt, $squaredEuclidean, $dCandidate, $dNeighbour, $zCur, $xCur, $xPos, $zPos, $xDist, $zDist, $dist;
    $c = $x * 1.0;
    var$6 = $z * 1.0;
    $xInt = $c > 0.0 ? $c | 0 : ($c | 0) - 1 | 0;
    $zInt = var$6 > 0.0 ? var$6 | 0 : (var$6 | 0) - 1 | 0;
    $squaredEuclidean = $this.$distanceMethod ? 0 : 1;
    $dCandidate = 3.2E7;
    $dNeighbour = 3.2E7;
    $zCur = $zInt - 2 | 0;
    while ($zCur <= ($zInt + 2 | 0)) {
        $xCur = $xInt - 2 | 0;
        while ($xCur <= ($xInt + 2 | 0)) {
            $xPos = $xCur + ru_CellNoise_valueNoise2D($xCur, $zCur, $this.$seed);
            $zPos = $zCur + ru_CellNoise_valueNoise2D($xCur, $zCur, $this.$seedOffset);
            $xDist = $xPos - $c;
            $zDist = $zPos - var$6;
            $dist = !$squaredEuclidean ? ru_CellNoise_getDistance2D($this, $xDist, $zDist) : $xDist * $xDist + $zDist * $zDist;
            if (!($dist < $dCandidate)) {
                if (!($dist < $dNeighbour)) {
                    $dist = $dCandidate;
                    $dCandidate = $dNeighbour;
                } else {
                    $x = $dCandidate;
                    $dCandidate = $dist;
                    $dist = $x;
                }
            }
            $xCur = $xCur + 1 | 0;
            $dNeighbour = $dCandidate;
            $dCandidate = $dist;
        }
        $zCur = $zCur + 1 | 0;
    }
    if ($squaredEuclidean) {
        $dCandidate = jl_Math_sqrt($dCandidate) / 1.4142135623730951;
        $dNeighbour = jl_Math_sqrt($dNeighbour) / 1.4142135623730951;
    }
    $c = $dNeighbour - $dCandidate;
    if (!($c < $width))
        return 0.0;
    return Math.fround(Math.fround(Math.fround($c / $width) - 1.0) * $depth);
},
ru_CellNoise_valueNoise2D = ($x, $z, $seed) => {
    // The polynomial is observed only modulo 2^31. imul preserves these low
    // bits exactly, including Java int/long overflow and negative coordinates.
    const seed32 = Number(BigInt.asIntN(32, $seed));
    const n = (Math.imul(1619, $x) + Math.imul(6971, $z) + Math.imul(1013, seed32)) & 2147483647;
    const v = (n >>> 13) ^ n;
    const hash = (Math.imul(v, (Math.imul(Math.imul(v, v), 60493) + 19990303) | 0) + 1376312589) & 2147483647;
    return 1 - hash / 1073741824;
},
ru_CellNoise_mapRiverCandidates = ($this, $minX, $minZ, $maxX, $maxZ) => {
    let $left, $right, $top, $bottom, $x, $z, $xInt, $zInt, $first, $second, $third, $zCur, $xCur, $xPos, $zPos, $xDistance, $zDistance, $distance, $dx, $dz, $margin;
    $left = $minX > 0.0 ? $minX | 0 : ($minX | 0) - 1 | 0;
    $right = $maxX > 0.0 ? $maxX | 0 : ($maxX | 0) - 1 | 0;
    $top = $minZ > 0.0 ? $minZ | 0 : ($minZ | 0) - 1 | 0;
    $bottom = $maxZ > 0.0 ? $maxZ | 0 : ($maxZ | 0) - 1 | 0;
    if ($left == $right && $top == $bottom) {
        $x = ($minX + $maxX) * 0.5;
        $z = ($minZ + $maxZ) * 0.5;
        $xInt = $x > 0.0 ? $x | 0 : ($x | 0) - 1 | 0;
        $zInt = $z > 0.0 ? $z | 0 : ($z | 0) - 1 | 0;
        $first = Infinity;
        $second = Infinity;
        $third = Infinity;
        $zCur = $zInt - 2 | 0;
        while ($zCur <= ($zInt + 2 | 0)) {
            $xCur = $xInt - 2 | 0;
            while ($xCur <= ($xInt + 2 | 0)) {
                $xPos = $xCur + ru_CellNoise_valueNoise2D($xCur, $zCur, $this.$seed);
                $zPos = $zCur + ru_CellNoise_valueNoise2D($xCur, $zCur, $this.$seedOffset);
                $xDistance = $xPos - $x;
                $zDistance = $zPos - $z;
                $distance = jl_Math_sqrt($xDistance * $xDistance + $zDistance * $zDistance) / 1.4142135623730951;
                if (!($distance < $first)) {
                    if ($distance < $second) {
                        $dx = $first;
                        $first = $distance;
                        $distance = $dx;
                    } else if (!($distance < $third)) {
                        $dx = $second;
                        $distance = $first;
                        $second = $third;
                        $first = $dx;
                    } else {
                        $dx = $second;
                        $xPos = $first;
                        $second = $distance;
                        $first = $dx;
                        $distance = $xPos;
                    }
                }
                $xCur = $xCur + 1 | 0;
                $third = $second;
                $second = $first;
                $first = $distance;
            }
            $zCur = $zCur + 1 | 0;
        }
        $dx = $maxX - $minX;
        $dz = $maxZ - $minZ;
        $margin = jl_Math_sqrt($dx * $dx + $dz * $dz) / 1.4142135623730951 + 1.0E-9;
        if ($second - $first - $margin > 0.16666666666666666)
            return 0;
        return !($third - $first - $margin > 0.03168) ? 3 : 1;
    }
    return 3;
};
function ru_ClimateBands() {
    let a = this; jl_Object.call(a);
    a.$snowLimit = 0.0;
    a.$coldLimit = 0.0;
    a.$foldLength = 0.0;
    a.$humidityWidth = 0.0;
}
let ru_ClimateBands__init_0 = ($this, $snowWidth, $coldWidth, $hotWidth, $humidityWidth) => {
    $snowWidth = $snowWidth / 2.0;
    $this.$snowLimit = $snowWidth;
    $snowWidth = $snowWidth + $coldWidth;
    $this.$coldLimit = $snowWidth;
    $this.$foldLength = $snowWidth + $hotWidth / 2.0;
    $this.$humidityWidth = $humidityWidth;
},
ru_ClimateBands__init_ = (var_0, var_1, var_2, var_3) => {
    let var_4 = new ru_ClimateBands();
    ru_ClimateBands__init_0(var_4, var_0, var_1, var_2, var_3);
    return var_4;
},
ru_ClimateBands_climateAt = ($this, $x, $z) => {
    let $position;
    $position = ru_ClimateBands_floorMod($z + $this.$coldLimit, $this.$foldLength * 2.0);
    $z = $this.$foldLength;
    if ($position > $z)
        $position = $z * 2.0 - $position;
    if ($position < $this.$snowLimit)
        return 1;
    if ($position < $this.$coldLimit)
        return 2;
    return !(ru_ClimateBands_floorMod($x, $this.$humidityWidth * 2.0) < $this.$humidityWidth) ? 3 : 4;
},
ru_ClimateBands_floorMod = ($value, $modulus) => {
    return $value - jl_Math_floor($value / $modulus) * $modulus;
};
function rs_Support$BiomeLists() {
    let a = this; jl_Object.call(a);
    a.$core = null;
    a.$border0 = null;
    a.$coldBorder = null;
    a.$hotBorder = null;
    a.$veryColdBorder = null;
    a.$veryHotBorder = null;
    a.$littoral = null;
    a.$small0 = null;
    a.$island = null;
    a.$smallIsland = null;
    a.$largeIsland = null;
}
let rs_Support$BiomeLists__init_0 = $this => {
    $this.$core = ju_ArrayList__init_();
    $this.$border0 = ju_ArrayList__init_();
    $this.$coldBorder = ju_ArrayList__init_();
    $this.$hotBorder = ju_ArrayList__init_();
    $this.$veryColdBorder = ju_ArrayList__init_();
    $this.$veryHotBorder = ju_ArrayList__init_();
    $this.$littoral = ju_ArrayList__init_();
    $this.$small0 = ju_ArrayList__init_();
    $this.$island = ju_ArrayList__init_();
    $this.$smallIsland = ju_ArrayList__init_();
    $this.$largeIsland = ju_ArrayList__init_();
},
rs_Support$BiomeLists__init_ = () => {
    let var_0 = new rs_Support$BiomeLists();
    rs_Support$BiomeLists__init_0(var_0);
    return var_0;
};
function nmw_World() {
    jl_Object.call(this);
    this.$seed1 = Long_ZERO;
}
let nmw_World_getBiomeGenForCoords = ($this, $x, $z) => {
    aw_Rwg2Exports_$callClinit();
    return rw_ChunkManagerRealistic_getBiomeGenAt(aw_Rwg2Exports_manager, $x, $z);
},
ru_CanyonColor = $rt_classWithoutFields(),
ru_CanyonColor_claycolor = null,
ru_CanyonColor_$callClinit = () => {
    ru_CanyonColor_$callClinit = $rt_eraseClinit(ru_CanyonColor);
    ru_CanyonColor__clinit_();
},
ru_CanyonColor__clinit_ = () => {
    ru_CanyonColor_claycolor = $rt_createByteArray(256);
},
nmu_MathHelper = $rt_classWithoutFields(),
aw_BiomeTemperatures = $rt_classWithoutFields(),
aw_BiomeTemperatures_get = $id => {
    let var$2;
    a: {
        switch ($id) {
            case 0:
                break;
            case 1:
                return 0.800000011920929;
            case 2:
                return 2.0;
            case 3:
                return 0.20000000298023224;
            case 4:
                return 0.699999988079071;
            case 5:
                return 0.25;
            case 6:
                return 0.800000011920929;
            case 7:
                return 0.5;
            case 8:
                return 2.0;
            case 9:
                return 0.5;
            case 10:
                return 0.0;
            case 11:
                return 0.0;
            case 12:
                return 0.0;
            case 13:
                return 0.0;
            case 14:
                return 0.8999999761581421;
            case 15:
                return 0.8999999761581421;
            case 16:
                return 0.800000011920929;
            case 17:
                return 2.0;
            case 18:
                return 0.699999988079071;
            case 19:
                return 0.25;
            case 20:
                return 0.20000000298023224;
            case 21:
                return 0.949999988079071;
            case 22:
                return 0.949999988079071;
            case 23:
                return 0.949999988079071;
            case 24:
                return 0.5;
            case 25:
                return 0.20000000298023224;
            case 26:
                return 0.05000000074505806;
            case 27:
                return 0.6000000238418579;
            case 28:
                return 0.6000000238418579;
            case 29:
                return 0.699999988079071;
            case 30:
                return (-0.5);
            case 31:
                return (-0.5);
            case 32:
                return 0.30000001192092896;
            case 33:
                return 0.30000001192092896;
            case 34:
                return 0.20000000298023224;
            case 35:
                return 1.2000000476837158;
            case 36:
                return 1.0;
            case 37:
                return 2.0;
            case 38:
                return 2.0;
            case 39:
                return 2.0;
            case 40:
                return 0.0;
            case 41:
                return 0.0;
            case 42:
                return 0.05000000074505806;
            case 43:
                return 1.2000000476837158;
            case 44:
                return 0.800000011920929;
            case 45:
                return 0.5;
            case 46:
            case 55:
            case 93:
            case 116:
            case 124:
            case 125:
            case 139:
            case 145:
            case 146:
            case 147:
            case 148:
            case 150:
            case 152:
            case 153:
            case 154:
            case 159:
            case 161:
            case 168:
            case 169:
            case 174:
            case 183:
            case 194:
            case 195:
            case 197:
            case 198:
            case 240:
            case 241:
            case 242:
            case 243:
            case 244:
            case 245:
            case 246:
            case 247:
            case 248:
            case 249:
            case 250:
            case 251:
            case 252:
            case 253:
            case 254:
            case 255:
            case 256:
            case 257:
            case 258:
            case 259:
            case 260:
            case 261:
            case 262:
            case 263:
            case 264:
            case 265:
            case 266:
            case 267:
            case 268:
            case 269:
            case 270:
            case 271:
            case 272:
            case 273:
            case 274:
            case 275:
            case 276:
            case 277:
            case 278:
            case 279:
            case 280:
            case 281:
            case 282:
            case 283:
            case 284:
            case 285:
            case 286:
            case 287:
            case 288:
            case 289:
            case 290:
            case 291:
            case 292:
            case 293:
            case 294:
            case 295:
            case 296:
            case 297:
            case 298:
            case 299:
                break a;
            case 47:
                return 0.5;
            case 48:
                return 1.2000000476837158;
            case 49:
                return 1.0;
            case 50:
                return 1.0;
            case 51:
                return 0.800000011920929;
            case 52:
                return 0.6000000238418579;
            case 53:
                return 0.5;
            case 54:
                return 0.5;
            case 56:
                return 1.0;
            case 57:
                return 0.4000000059604645;
            case 58:
                return 0.699999988079071;
            case 59:
                return 0.6000000238418579;
            case 60:
                return 1.0;
            case 61:
                return 0.8999999761581421;
            case 62:
                return 0.4000000059604645;
            case 63:
                return 0.6000000238418579;
            case 64:
                return 0.0;
            case 65:
                return 0.8999999761581421;
            case 66:
                return 0.699999988079071;
            case 67:
                return 0.0;
            case 68:
                return 0.6000000238418579;
            case 69:
                return 0.699999988079071;
            case 70:
                return 0.800000011920929;
            case 71:
                return 0.5;
            case 72:
                return 0.800000011920929;
            case 73:
                return 0.5;
            case 74:
                return 0.5;
            case 75:
                return 0.5;
            case 76:
                return 0.6000000238418579;
            case 77:
                return 1.100000023841858;
            case 78:
                return 0.699999988079071;
            case 79:
                return 0.699999988079071;
            case 80:
                return 0.800000011920929;
            case 81:
                return 0.20000000298023224;
            case 82:
                return 0.5;
            case 83:
                return 0.699999988079071;
            case 84:
                return 0.699999988079071;
            case 85:
                return 0.5;
            case 86:
                return 0.5;
            case 87:
                return 0.699999988079071;
            case 88:
                return 2.0;
            case 89:
                return 0.5;
            case 90:
                return 0.699999988079071;
            case 91:
                return 0.699999988079071;
            case 92:
                return 1.2999999523162842;
            case 94:
                return 2.0;
            case 95:
                return 0.800000011920929;
            case 96:
                return 0.800000011920929;
            case 97:
                return 1.0;
            case 98:
                return 0.699999988079071;
            case 99:
                return 0.5;
            case 100:
                return 1.2000000476837158;
            case 101:
                return 0.5;
            case 102:
                return 0.5;
            case 103:
                return 0.5;
            case 104:
                return 0.6000000238418579;
            case 105:
                return 0.5;
            case 106:
                return 0.800000011920929;
            case 107:
                return 0.0;
            case 108:
                return 2.0;
            case 109:
                return 0.699999988079071;
            case 110:
                return 0.699999988079071;
            case 111:
                return 0.800000011920929;
            case 112:
                return 0.6000000238418579;
            case 113:
                return 1.2000000476837158;
            case 114:
                return 1.2000000476837158;
            case 115:
                return 0.20000000298023224;
            case 117:
                return 2.0;
            case 118:
                return 2.0;
            case 119:
                return 1.0;
            case 120:
                return 0.6000000238418579;
            case 121:
                return 0.6000000238418579;
            case 122:
                return 1.0;
            case 123:
                return 0.699999988079071;
            case 126:
                return 0.5;
            case 127:
                return 2.0;
            case 128:
                return 2.0;
            case 129:
                return 0.800000011920929;
            case 130:
                return 2.0;
            case 131:
                return 0.20000000298023224;
            case 132:
                return 0.699999988079071;
            case 133:
                return 0.25;
            case 134:
                return 0.800000011920929;
            case 135:
                return (-100.0);
            case 136:
                return 2.0;
            case 137:
                return 2.0;
            case 138:
                return 2.0;
            case 140:
                return 0.0;
            case 141:
                return 0.5;
            case 142:
                return 0.5;
            case 143:
                return 0.5;
            case 144:
                return 0.5;
            case 149:
                return 0.949999988079071;
            case 151:
                return 0.949999988079071;
            case 155:
                return 0.6000000238418579;
            case 156:
                return 0.6000000238418579;
            case 157:
                return 0.699999988079071;
            case 158:
                return (-0.5);
            case 160:
                return 0.25;
            case 162:
                return 0.20000000298023224;
            case 163:
                return 1.100000023841858;
            case 164:
                return 1.0;
            case 165:
                return 2.0;
            case 166:
                return 2.0;
            case 167:
                return 2.0;
            case 170:
                return 0.800000011920929;
            case 171:
                return 0.699999988079071;
            case 172:
                return 0.699999988079071;
            case 173:
                return 0.800000011920929;
            case 175:
                return 1.0;
            case 176:
                return 0.0;
            case 177:
                return 0.4000000059604645;
            case 178:
                return 0.30000001192092896;
            case 179:
                return 0.6600000262260437;
            case 180:
                return 0.5;
            case 181:
                return 0.800000011920929;
            case 182:
                return 0.8999999761581421;
            case 184:
                return 0.5;
            case 185:
                return 0.800000011920929;
            case 186:
                return 0.30000001192092896;
            case 187:
                return 0.5;
            case 188:
                return 0.699999988079071;
            case 189:
                return 0.5;
            case 190:
                return 0.5;
            case 191:
                return 0.5;
            case 192:
                return 0.699999988079071;
            case 193:
                return 0.5;
            case 196:
                return 0.125;
            case 199:
                return 0.5;
            case 200:
                return 0.0;
            case 201:
                return 0.5;
            case 202:
                return 0.5;
            case 203:
                return 1.0;
            case 204:
                return 0.5;
            case 205:
                return 0.800000011920929;
            case 206:
                return 0.5;
            case 207:
                return 0.800000011920929;
            case 208:
                return 0.5;
            case 209:
                return 0.8999999761581421;
            case 210:
                return 0.5;
            case 211:
                return 0.8999999761581421;
            case 212:
                return 0.5;
            case 213:
                return 0.0;
            case 214:
                return 0.5;
            case 215:
                return 0.5;
            case 216:
                return 0.800000011920929;
            case 217:
                return 0.5;
            case 218:
                return 0.800000011920929;
            case 219:
                return 0.5;
            case 220:
                return 1.159999966621399;
            case 221:
                return 1.159999966621399;
            case 222:
                return 1.159999966621399;
            case 223:
                return 0.8999999761581421;
            case 224:
                return 0.0;
            case 225:
                return 0.0;
            case 226:
                return 0.20000000298023224;
            case 227:
                return 0.5;
            case 228:
                return 0.8999999761581421;
            case 229:
                return 0.800000011920929;
            case 230:
                return 1.0;
            case 231:
                return 0.6000000238418579;
            case 232:
                return 0.800000011920929;
            case 233:
                return 0.699999988079071;
            case 234:
                return 0.8999999761581421;
            case 235:
                return 0.8999999761581421;
            case 236:
                return 0.800000011920929;
            case 237:
                return 0.8999999761581421;
            case 238:
                return 1.159999966621399;
            case 239:
                return 1.159999966621399;
            case 300:
                return 0.0;
            case 301:
                return 0.5;
            case 302:
                return 0.800000011920929;
            case 303:
                return 0.800000011920929;
            case 304:
                return 0.8999999761581421;
            case 305:
                return 0.8999999761581421;
            case 306:
                return 0.0;
            case 307:
                return 0.5;
            case 308:
                return 0.800000011920929;
            case 309:
                return 0.800000011920929;
            case 310:
                return 0.8999999761581421;
            case 311:
                return 0.8999999761581421;
            case 312:
                return 0.0;
            case 313:
                return 0.0;
            case 314:
                return 0.20000000298023224;
            case 315:
                return 0.5;
            case 316:
                return 0.8999999761581421;
            case 317:
                return 0.800000011920929;
            case 318:
                return 1.0;
            case 319:
                return 0.6000000238418579;
            case 320:
                return 0.800000011920929;
            case 321:
                return 0.699999988079071;
            case 322:
                return 0.8999999761581421;
            case 323:
                return 0.8999999761581421;
            case 324:
                return 0.800000011920929;
            case 325:
                return 0.8999999761581421;
            case 326:
                return 0.8999999761581421;
            case 327:
                return 0.8999999761581421;
            case 328:
                return 0.8999999761581421;
            case 329:
                return 0.8999999761581421;
            default:
                break a;
        }
        return 0.5;
    }
    var$2 = new jl_IllegalArgumentException;
    jl_RuntimeException__init_(var$2, jl_AbstractStringBuilder_toString(jl_StringBuilder_append0(jl_StringBuilder_append(jl_StringBuilder__init_(), $rt_s(142)), $id)));
    $rt_throw(var$2);
},
aw_BiomeSurfaces = $rt_classWithoutFields(),
aw_BiomeSurfaces_top = $id => {
    a: {
        switch ($id) {
            case 0:
                break;
            case 1:
                return nmb_Block_named($rt_s(90));
            case 2:
                return nmb_Block_named($rt_s(96));
            case 3:
                return nmb_Block_named($rt_s(90));
            case 4:
                return nmb_Block_named($rt_s(90));
            case 5:
                return nmb_Block_named($rt_s(90));
            case 6:
                return nmb_Block_named($rt_s(90));
            case 7:
                return nmb_Block_named($rt_s(90));
            case 8:
                return nmb_Block_named($rt_s(143));
            case 9:
                return nmb_Block_named($rt_s(86));
            case 10:
                return nmb_Block_named($rt_s(90));
            case 11:
                return nmb_Block_named($rt_s(90));
            case 12:
                return nmb_Block_named($rt_s(90));
            case 13:
                return nmb_Block_named($rt_s(90));
            case 14:
                return nmb_Block_named($rt_s(144));
            case 15:
                return nmb_Block_named($rt_s(144));
            case 16:
                return nmb_Block_named($rt_s(96));
            case 17:
                return nmb_Block_named($rt_s(96));
            case 18:
                return nmb_Block_named($rt_s(90));
            case 19:
                return nmb_Block_named($rt_s(90));
            case 20:
                return nmb_Block_named($rt_s(90));
            case 21:
                return nmb_Block_named($rt_s(90));
            case 22:
                return nmb_Block_named($rt_s(90));
            case 23:
                return nmb_Block_named($rt_s(90));
            case 24:
                return nmb_Block_named($rt_s(90));
            case 25:
                return nmb_Block_named($rt_s(100));
            case 26:
                return nmb_Block_named($rt_s(96));
            case 27:
                return nmb_Block_named($rt_s(90));
            case 28:
                return nmb_Block_named($rt_s(90));
            case 29:
                return nmb_Block_named($rt_s(90));
            case 30:
                return nmb_Block_named($rt_s(90));
            case 31:
                return nmb_Block_named($rt_s(90));
            case 32:
                return nmb_Block_named($rt_s(90));
            case 33:
                return nmb_Block_named($rt_s(90));
            case 34:
                return nmb_Block_named($rt_s(90));
            case 35:
                return nmb_Block_named($rt_s(90));
            case 36:
                return nmb_Block_named($rt_s(90));
            case 37:
                return nmb_Block_named($rt_s(96));
            case 38:
                return nmb_Block_named($rt_s(96));
            case 39:
                return nmb_Block_named($rt_s(96));
            case 40:
                return nmb_Block_named($rt_s(90));
            case 41:
                return nmb_Block_named($rt_s(98));
            case 42:
                return nmb_Block_named($rt_s(90));
            case 43:
                return nmb_Block_named($rt_s(90));
            case 44:
                return nmb_Block_named($rt_s(90));
            case 45:
                return nmb_Block_named($rt_s(90));
            case 46:
            case 55:
            case 93:
            case 116:
            case 124:
            case 125:
            case 139:
            case 145:
            case 146:
            case 147:
            case 148:
            case 150:
            case 152:
            case 153:
            case 154:
            case 159:
            case 161:
            case 168:
            case 169:
            case 174:
            case 183:
            case 194:
            case 195:
            case 197:
            case 198:
            case 240:
            case 241:
            case 242:
            case 243:
            case 244:
            case 245:
            case 246:
            case 247:
            case 248:
            case 249:
            case 250:
            case 251:
            case 252:
            case 253:
            case 254:
            case 255:
            case 256:
            case 257:
            case 258:
            case 259:
            case 260:
            case 261:
            case 262:
            case 263:
            case 264:
            case 265:
            case 266:
            case 267:
            case 268:
            case 269:
            case 270:
            case 271:
            case 272:
            case 273:
            case 274:
            case 275:
            case 276:
            case 277:
            case 278:
            case 279:
            case 280:
            case 281:
            case 282:
            case 283:
            case 284:
            case 285:
            case 286:
            case 287:
            case 288:
            case 289:
            case 290:
            case 291:
            case 292:
            case 293:
            case 294:
            case 295:
            case 296:
            case 297:
            case 298:
            case 299:
                break a;
            case 47:
                return nmb_Block_named($rt_s(90));
            case 48:
                return nmb_Block_named($rt_s(90));
            case 49:
                return nmb_Block_named($rt_s(145));
            case 50:
                return nmb_Block_named($rt_s(145));
            case 51:
                return nmb_Block_named($rt_s(90));
            case 52:
                return nmb_Block_named($rt_s(90));
            case 53:
                return nmb_Block_named($rt_s(90));
            case 54:
                return nmb_Block_named($rt_s(90));
            case 56:
                return nmb_Block_named($rt_s(146));
            case 57:
                return nmb_Block_named($rt_s(90));
            case 58:
                return nmb_Block_named($rt_s(90));
            case 59:
                return nmb_Block_named($rt_s(90));
            case 60:
                return nmb_Block_named($rt_s(96));
            case 61:
                return nmb_Block_named($rt_s(90));
            case 62:
                return nmb_Block_named($rt_s(90));
            case 63:
                return nmb_Block_named($rt_s(90));
            case 64:
                return nmb_Block_named($rt_s(90));
            case 65:
                return nmb_Block_named($rt_s(90));
            case 66:
                return nmb_Block_named($rt_s(147));
            case 67:
                return nmb_Block_named($rt_s(148));
            case 68:
                return nmb_Block_named($rt_s(90));
            case 69:
                return nmb_Block_named($rt_s(90));
            case 70:
                return nmb_Block_named($rt_s(90));
            case 71:
                return nmb_Block_named($rt_s(90));
            case 72:
                return nmb_Block_named($rt_s(90));
            case 73:
                return nmb_Block_named($rt_s(90));
            case 74:
                return nmb_Block_named($rt_s(90));
            case 75:
                return nmb_Block_named($rt_s(90));
            case 76:
                return nmb_Block_named($rt_s(90));
            case 77:
                return nmb_Block_named($rt_s(149));
            case 78:
                return nmb_Block_named($rt_s(90));
            case 79:
                return nmb_Block_named($rt_s(90));
            case 80:
                return nmb_Block_named($rt_s(96));
            case 81:
                return nmb_Block_named($rt_s(90));
            case 82:
                return nmb_Block_named($rt_s(90));
            case 83:
                return nmb_Block_named($rt_s(90));
            case 84:
                return nmb_Block_named($rt_s(90));
            case 85:
                return nmb_Block_named($rt_s(90));
            case 86:
                return nmb_Block_named($rt_s(90));
            case 87:
                return nmb_Block_named($rt_s(90));
            case 88:
                return nmb_Block_named($rt_s(90));
            case 89:
                return nmb_Block_named($rt_s(90));
            case 90:
                return nmb_Block_named($rt_s(90));
            case 91:
                return nmb_Block_named($rt_s(150));
            case 92:
                return nmb_Block_named($rt_s(151));
            case 94:
                return nmb_Block_named($rt_s(148));
            case 95:
                return nmb_Block_named($rt_s(90));
            case 96:
                return nmb_Block_named($rt_s(152));
            case 97:
                return nmb_Block_named($rt_s(90));
            case 98:
                return nmb_Block_named($rt_s(90));
            case 99:
                return nmb_Block_named($rt_s(90));
            case 100:
                return nmb_Block_named($rt_s(90));
            case 101:
                return nmb_Block_named($rt_s(90));
            case 102:
                return nmb_Block_named($rt_s(90));
            case 103:
                return nmb_Block_named($rt_s(90));
            case 104:
                return nmb_Block_named($rt_s(90));
            case 105:
                return nmb_Block_named($rt_s(90));
            case 106:
                return nmb_Block_named($rt_s(90));
            case 107:
                return nmb_Block_named($rt_s(90));
            case 108:
                return nmb_Block_named($rt_s(153));
            case 109:
                return nmb_Block_named($rt_s(90));
            case 110:
                return nmb_Block_named($rt_s(90));
            case 111:
                return nmb_Block_named($rt_s(90));
            case 112:
                return nmb_Block_named($rt_s(90));
            case 113:
                return nmb_Block_named($rt_s(90));
            case 114:
                return nmb_Block_named($rt_s(90));
            case 115:
                return nmb_Block_named($rt_s(90));
            case 117:
                return nmb_Block_named($rt_s(154));
            case 118:
                return nmb_Block_named($rt_s(155));
            case 119:
                return nmb_Block_named($rt_s(156));
            case 120:
                return nmb_Block_named($rt_s(90));
            case 121:
                return nmb_Block_named($rt_s(90));
            case 122:
                return nmb_Block_named($rt_s(96));
            case 123:
                return nmb_Block_named($rt_s(90));
            case 126:
                return nmb_Block_named($rt_s(90));
            case 127:
                return nmb_Block_named($rt_s(96));
            case 128:
                return nmb_Block_named($rt_s(143));
            case 129:
                return nmb_Block_named($rt_s(90));
            case 130:
                return nmb_Block_named($rt_s(96));
            case 131:
                return nmb_Block_named($rt_s(90));
            case 132:
                return nmb_Block_named($rt_s(90));
            case 133:
                return nmb_Block_named($rt_s(90));
            case 134:
                return nmb_Block_named($rt_s(90));
            case 135:
                return nmb_Block_named($rt_s(90));
            case 136:
                return nmb_Block_named($rt_s(157));
            case 137:
                return nmb_Block_named($rt_s(158));
            case 138:
                return nmb_Block_named($rt_s(159));
            case 140:
                return nmb_Block_named($rt_s(98));
            case 141:
                return nmb_Block_named($rt_s(90));
            case 142:
                return nmb_Block_named($rt_s(90));
            case 143:
                return nmb_Block_named($rt_s(90));
            case 144:
                return nmb_Block_named($rt_s(90));
            case 149:
                return nmb_Block_named($rt_s(90));
            case 151:
                return nmb_Block_named($rt_s(90));
            case 155:
                return nmb_Block_named($rt_s(90));
            case 156:
                return nmb_Block_named($rt_s(90));
            case 157:
                return nmb_Block_named($rt_s(90));
            case 158:
                return nmb_Block_named($rt_s(90));
            case 160:
                return nmb_Block_named($rt_s(90));
            case 162:
                return nmb_Block_named($rt_s(90));
            case 163:
                return nmb_Block_named($rt_s(90));
            case 164:
                return nmb_Block_named($rt_s(90));
            case 165:
                return nmb_Block_named($rt_s(96));
            case 166:
                return nmb_Block_named($rt_s(96));
            case 167:
                return nmb_Block_named($rt_s(96));
            case 170:
                return nmb_Block_named($rt_s(90));
            case 171:
                return nmb_Block_named($rt_s(90));
            case 172:
                return nmb_Block_named($rt_s(90));
            case 173:
                return nmb_Block_named($rt_s(90));
            case 175:
                return nmb_Block_named($rt_s(90));
            case 176:
                return nmb_Block_named($rt_s(90));
            case 177:
                return nmb_Block_named($rt_s(90));
            case 178:
                return nmb_Block_named($rt_s(160));
            case 179:
                return nmb_Block_named($rt_s(90));
            case 180:
                return nmb_Block_named($rt_s(90));
            case 181:
                return nmb_Block_named($rt_s(90));
            case 182:
                return nmb_Block_named($rt_s(90));
            case 184:
                return nmb_Block_named($rt_s(90));
            case 185:
                return nmb_Block_named($rt_s(90));
            case 186:
                return nmb_Block_named($rt_s(160));
            case 187:
                return nmb_Block_named($rt_s(90));
            case 188:
                return nmb_Block_named($rt_s(90));
            case 189:
                return nmb_Block_named($rt_s(90));
            case 190:
                return nmb_Block_named($rt_s(90));
            case 191:
                return nmb_Block_named($rt_s(86));
            case 192:
                return nmb_Block_named($rt_s(90));
            case 193:
                return nmb_Block_named($rt_s(90));
            case 196:
                return nmb_Block_named($rt_s(90));
            case 199:
                return nmb_Block_named($rt_s(161));
            case 200:
                return nmb_Block_named($rt_s(90));
            case 201:
                return nmb_Block_named($rt_s(90));
            case 202:
                return nmb_Block_named($rt_s(90));
            case 203:
                return nmb_Block_named($rt_s(162));
            case 204:
                return nmb_Block_named($rt_s(163));
            case 205:
                return nmb_Block_named($rt_s(90));
            case 206:
                return nmb_Block_named($rt_s(163));
            case 207:
                return nmb_Block_named($rt_s(90));
            case 208:
                return nmb_Block_named($rt_s(163));
            case 209:
                return nmb_Block_named($rt_s(90));
            case 210:
                return nmb_Block_named($rt_s(163));
            case 211:
                return nmb_Block_named($rt_s(90));
            case 212:
                return nmb_Block_named($rt_s(90));
            case 213:
                return nmb_Block_named($rt_s(90));
            case 214:
                return nmb_Block_named($rt_s(90));
            case 215:
                return nmb_Block_named($rt_s(164));
            case 216:
                return nmb_Block_named($rt_s(90));
            case 217:
                return nmb_Block_named($rt_s(164));
            case 218:
                return nmb_Block_named($rt_s(90));
            case 219:
                return nmb_Block_named($rt_s(165));
            case 220:
                return nmb_Block_named($rt_s(166));
            case 221:
                return nmb_Block_named($rt_s(166));
            case 222:
                return nmb_Block_named($rt_s(166));
            case 223:
                return nmb_Block_named($rt_s(90));
            case 224:
                return nmb_Block_named($rt_s(90));
            case 225:
                return nmb_Block_named($rt_s(90));
            case 226:
                return nmb_Block_named($rt_s(90));
            case 227:
                return nmb_Block_named($rt_s(90));
            case 228:
                return nmb_Block_named($rt_s(90));
            case 229:
                return nmb_Block_named($rt_s(90));
            case 230:
                return nmb_Block_named($rt_s(90));
            case 231:
                return nmb_Block_named($rt_s(90));
            case 232:
                return nmb_Block_named($rt_s(90));
            case 233:
                return nmb_Block_named($rt_s(90));
            case 234:
                return nmb_Block_named($rt_s(90));
            case 235:
                return nmb_Block_named($rt_s(90));
            case 236:
                return nmb_Block_named($rt_s(90));
            case 237:
                return nmb_Block_named($rt_s(90));
            case 238:
                return nmb_Block_named($rt_s(166));
            case 239:
                return nmb_Block_named($rt_s(166));
            case 300:
                return nmb_Block_named($rt_s(90));
            case 301:
                return nmb_Block_named($rt_s(90));
            case 302:
                return nmb_Block_named($rt_s(90));
            case 303:
                return nmb_Block_named($rt_s(90));
            case 304:
                return nmb_Block_named($rt_s(90));
            case 305:
                return nmb_Block_named($rt_s(90));
            case 306:
                return nmb_Block_named($rt_s(90));
            case 307:
                return nmb_Block_named($rt_s(90));
            case 308:
                return nmb_Block_named($rt_s(90));
            case 309:
                return nmb_Block_named($rt_s(90));
            case 310:
                return nmb_Block_named($rt_s(90));
            case 311:
                return nmb_Block_named($rt_s(90));
            case 312:
                return nmb_Block_named($rt_s(90));
            case 313:
                return nmb_Block_named($rt_s(90));
            case 314:
                return nmb_Block_named($rt_s(90));
            case 315:
                return nmb_Block_named($rt_s(90));
            case 316:
                return nmb_Block_named($rt_s(90));
            case 317:
                return nmb_Block_named($rt_s(90));
            case 318:
                return nmb_Block_named($rt_s(90));
            case 319:
                return nmb_Block_named($rt_s(90));
            case 320:
                return nmb_Block_named($rt_s(90));
            case 321:
                return nmb_Block_named($rt_s(90));
            case 322:
                return nmb_Block_named($rt_s(90));
            case 323:
                return nmb_Block_named($rt_s(90));
            case 324:
                return nmb_Block_named($rt_s(90));
            case 325:
                return nmb_Block_named($rt_s(90));
            case 326:
                return nmb_Block_named($rt_s(90));
            case 327:
                return nmb_Block_named($rt_s(90));
            case 328:
                return nmb_Block_named($rt_s(90));
            case 329:
                return nmb_Block_named($rt_s(90));
            default:
                break a;
        }
        return nmb_Block_named($rt_s(90));
    }
    $rt_throw(jl_IllegalArgumentException__init_(jl_StringBuilder_toString(jl_StringBuilder_append0(jl_StringBuilder_append(jl_StringBuilder__init_(), $rt_s(167)), $id))));
},
aw_BiomeSurfaces_filler = $id => {
    a: {
        switch ($id) {
            case 0:
                break;
            case 1:
                return nmb_Block_named($rt_s(86));
            case 2:
                return nmb_Block_named($rt_s(96));
            case 3:
                return nmb_Block_named($rt_s(86));
            case 4:
                return nmb_Block_named($rt_s(86));
            case 5:
                return nmb_Block_named($rt_s(86));
            case 6:
                return nmb_Block_named($rt_s(86));
            case 7:
                return nmb_Block_named($rt_s(86));
            case 8:
                return nmb_Block_named($rt_s(143));
            case 9:
                return nmb_Block_named($rt_s(86));
            case 10:
                return nmb_Block_named($rt_s(86));
            case 11:
                return nmb_Block_named($rt_s(86));
            case 12:
                return nmb_Block_named($rt_s(86));
            case 13:
                return nmb_Block_named($rt_s(86));
            case 14:
                return nmb_Block_named($rt_s(86));
            case 15:
                return nmb_Block_named($rt_s(86));
            case 16:
                return nmb_Block_named($rt_s(96));
            case 17:
                return nmb_Block_named($rt_s(96));
            case 18:
                return nmb_Block_named($rt_s(86));
            case 19:
                return nmb_Block_named($rt_s(86));
            case 20:
                return nmb_Block_named($rt_s(86));
            case 21:
                return nmb_Block_named($rt_s(86));
            case 22:
                return nmb_Block_named($rt_s(86));
            case 23:
                return nmb_Block_named($rt_s(86));
            case 24:
                return nmb_Block_named($rt_s(86));
            case 25:
                return nmb_Block_named($rt_s(100));
            case 26:
                return nmb_Block_named($rt_s(96));
            case 27:
                return nmb_Block_named($rt_s(86));
            case 28:
                return nmb_Block_named($rt_s(86));
            case 29:
                return nmb_Block_named($rt_s(86));
            case 30:
                return nmb_Block_named($rt_s(86));
            case 31:
                return nmb_Block_named($rt_s(86));
            case 32:
                return nmb_Block_named($rt_s(86));
            case 33:
                return nmb_Block_named($rt_s(86));
            case 34:
                return nmb_Block_named($rt_s(86));
            case 35:
                return nmb_Block_named($rt_s(86));
            case 36:
                return nmb_Block_named($rt_s(86));
            case 37:
                return nmb_Block_named($rt_s(99));
            case 38:
                return nmb_Block_named($rt_s(99));
            case 39:
                return nmb_Block_named($rt_s(99));
            case 40:
                return nmb_Block_named($rt_s(86));
            case 41:
                return nmb_Block_named($rt_s(98));
            case 42:
                return nmb_Block_named($rt_s(86));
            case 43:
                return nmb_Block_named($rt_s(86));
            case 44:
                return nmb_Block_named($rt_s(86));
            case 45:
                return nmb_Block_named($rt_s(86));
            case 46:
            case 55:
            case 93:
            case 116:
            case 124:
            case 125:
            case 139:
            case 145:
            case 146:
            case 147:
            case 148:
            case 150:
            case 152:
            case 153:
            case 154:
            case 159:
            case 161:
            case 168:
            case 169:
            case 174:
            case 183:
            case 194:
            case 195:
            case 197:
            case 198:
            case 240:
            case 241:
            case 242:
            case 243:
            case 244:
            case 245:
            case 246:
            case 247:
            case 248:
            case 249:
            case 250:
            case 251:
            case 252:
            case 253:
            case 254:
            case 255:
            case 256:
            case 257:
            case 258:
            case 259:
            case 260:
            case 261:
            case 262:
            case 263:
            case 264:
            case 265:
            case 266:
            case 267:
            case 268:
            case 269:
            case 270:
            case 271:
            case 272:
            case 273:
            case 274:
            case 275:
            case 276:
            case 277:
            case 278:
            case 279:
            case 280:
            case 281:
            case 282:
            case 283:
            case 284:
            case 285:
            case 286:
            case 287:
            case 288:
            case 289:
            case 290:
            case 291:
            case 292:
            case 293:
            case 294:
            case 295:
            case 296:
            case 297:
            case 298:
            case 299:
                break a;
            case 47:
                return nmb_Block_named($rt_s(86));
            case 48:
                return nmb_Block_named($rt_s(86));
            case 49:
                return nmb_Block_named($rt_s(145));
            case 50:
                return nmb_Block_named($rt_s(145));
            case 51:
                return nmb_Block_named($rt_s(86));
            case 52:
                return nmb_Block_named($rt_s(86));
            case 53:
                return nmb_Block_named($rt_s(86));
            case 54:
                return nmb_Block_named($rt_s(86));
            case 56:
                return nmb_Block_named($rt_s(146));
            case 57:
                return nmb_Block_named($rt_s(86));
            case 58:
                return nmb_Block_named($rt_s(86));
            case 59:
                return nmb_Block_named($rt_s(86));
            case 60:
                return nmb_Block_named($rt_s(96));
            case 61:
                return nmb_Block_named($rt_s(86));
            case 62:
                return nmb_Block_named($rt_s(86));
            case 63:
                return nmb_Block_named($rt_s(86));
            case 64:
                return nmb_Block_named($rt_s(86));
            case 65:
                return nmb_Block_named($rt_s(86));
            case 66:
                return nmb_Block_named($rt_s(86));
            case 67:
                return nmb_Block_named($rt_s(148));
            case 68:
                return nmb_Block_named($rt_s(86));
            case 69:
                return nmb_Block_named($rt_s(86));
            case 70:
                return nmb_Block_named($rt_s(86));
            case 71:
                return nmb_Block_named($rt_s(86));
            case 72:
                return nmb_Block_named($rt_s(86));
            case 73:
                return nmb_Block_named($rt_s(86));
            case 74:
                return nmb_Block_named($rt_s(86));
            case 75:
                return nmb_Block_named($rt_s(86));
            case 76:
                return nmb_Block_named($rt_s(86));
            case 77:
                return nmb_Block_named($rt_s(149));
            case 78:
                return nmb_Block_named($rt_s(86));
            case 79:
                return nmb_Block_named($rt_s(86));
            case 80:
                return nmb_Block_named($rt_s(96));
            case 81:
                return nmb_Block_named($rt_s(86));
            case 82:
                return nmb_Block_named($rt_s(86));
            case 83:
                return nmb_Block_named($rt_s(86));
            case 84:
                return nmb_Block_named($rt_s(86));
            case 85:
                return nmb_Block_named($rt_s(86));
            case 86:
                return nmb_Block_named($rt_s(86));
            case 87:
                return nmb_Block_named($rt_s(86));
            case 88:
                return nmb_Block_named($rt_s(86));
            case 89:
                return nmb_Block_named($rt_s(86));
            case 90:
                return nmb_Block_named($rt_s(86));
            case 91:
                return nmb_Block_named($rt_s(86));
            case 92:
                return nmb_Block_named($rt_s(151));
            case 94:
                return nmb_Block_named($rt_s(148));
            case 95:
                return nmb_Block_named($rt_s(86));
            case 96:
                return nmb_Block_named($rt_s(152));
            case 97:
                return nmb_Block_named($rt_s(86));
            case 98:
                return nmb_Block_named($rt_s(86));
            case 99:
                return nmb_Block_named($rt_s(86));
            case 100:
                return nmb_Block_named($rt_s(86));
            case 101:
                return nmb_Block_named($rt_s(86));
            case 102:
                return nmb_Block_named($rt_s(86));
            case 103:
                return nmb_Block_named($rt_s(86));
            case 104:
                return nmb_Block_named($rt_s(86));
            case 105:
                return nmb_Block_named($rt_s(86));
            case 106:
                return nmb_Block_named($rt_s(86));
            case 107:
                return nmb_Block_named($rt_s(86));
            case 108:
                return nmb_Block_named($rt_s(168));
            case 109:
                return nmb_Block_named($rt_s(86));
            case 110:
                return nmb_Block_named($rt_s(86));
            case 111:
                return nmb_Block_named($rt_s(86));
            case 112:
                return nmb_Block_named($rt_s(86));
            case 113:
                return nmb_Block_named($rt_s(86));
            case 114:
                return nmb_Block_named($rt_s(86));
            case 115:
                return nmb_Block_named($rt_s(86));
            case 117:
                return nmb_Block_named($rt_s(154));
            case 118:
                return nmb_Block_named($rt_s(155));
            case 119:
                return nmb_Block_named($rt_s(156));
            case 120:
                return nmb_Block_named($rt_s(86));
            case 121:
                return nmb_Block_named($rt_s(86));
            case 122:
                return nmb_Block_named($rt_s(96));
            case 123:
                return nmb_Block_named($rt_s(86));
            case 126:
                return nmb_Block_named($rt_s(86));
            case 127:
                return nmb_Block_named($rt_s(96));
            case 128:
                return nmb_Block_named($rt_s(143));
            case 129:
                return nmb_Block_named($rt_s(86));
            case 130:
                return nmb_Block_named($rt_s(96));
            case 131:
                return nmb_Block_named($rt_s(86));
            case 132:
                return nmb_Block_named($rt_s(86));
            case 133:
                return nmb_Block_named($rt_s(86));
            case 134:
                return nmb_Block_named($rt_s(86));
            case 135:
                return nmb_Block_named($rt_s(86));
            case 136:
                return nmb_Block_named($rt_s(157));
            case 137:
                return nmb_Block_named($rt_s(158));
            case 138:
                return nmb_Block_named($rt_s(143));
            case 140:
                return nmb_Block_named($rt_s(86));
            case 141:
                return nmb_Block_named($rt_s(86));
            case 142:
                return nmb_Block_named($rt_s(86));
            case 143:
                return nmb_Block_named($rt_s(86));
            case 144:
                return nmb_Block_named($rt_s(86));
            case 149:
                return nmb_Block_named($rt_s(86));
            case 151:
                return nmb_Block_named($rt_s(86));
            case 155:
                return nmb_Block_named($rt_s(86));
            case 156:
                return nmb_Block_named($rt_s(86));
            case 157:
                return nmb_Block_named($rt_s(86));
            case 158:
                return nmb_Block_named($rt_s(86));
            case 160:
                return nmb_Block_named($rt_s(86));
            case 162:
                return nmb_Block_named($rt_s(86));
            case 163:
                return nmb_Block_named($rt_s(86));
            case 164:
                return nmb_Block_named($rt_s(86));
            case 165:
                return nmb_Block_named($rt_s(99));
            case 166:
                return nmb_Block_named($rt_s(99));
            case 167:
                return nmb_Block_named($rt_s(99));
            case 170:
                return nmb_Block_named($rt_s(86));
            case 171:
                return nmb_Block_named($rt_s(86));
            case 172:
                return nmb_Block_named($rt_s(86));
            case 173:
                return nmb_Block_named($rt_s(86));
            case 175:
                return nmb_Block_named($rt_s(86));
            case 176:
                return nmb_Block_named($rt_s(86));
            case 177:
                return nmb_Block_named($rt_s(86));
            case 178:
                return nmb_Block_named($rt_s(160));
            case 179:
                return nmb_Block_named($rt_s(86));
            case 180:
                return nmb_Block_named($rt_s(86));
            case 181:
                return nmb_Block_named($rt_s(86));
            case 182:
                return nmb_Block_named($rt_s(86));
            case 184:
                return nmb_Block_named($rt_s(86));
            case 185:
                return nmb_Block_named($rt_s(86));
            case 186:
                return nmb_Block_named($rt_s(160));
            case 187:
                return nmb_Block_named($rt_s(86));
            case 188:
                return nmb_Block_named($rt_s(86));
            case 189:
                return nmb_Block_named($rt_s(86));
            case 190:
                return nmb_Block_named($rt_s(86));
            case 191:
                return nmb_Block_named($rt_s(86));
            case 192:
                return nmb_Block_named($rt_s(86));
            case 193:
                return nmb_Block_named($rt_s(86));
            case 196:
                return nmb_Block_named($rt_s(86));
            case 199:
                return nmb_Block_named($rt_s(169));
            case 200:
                return nmb_Block_named($rt_s(86));
            case 201:
                return nmb_Block_named($rt_s(86));
            case 202:
                return nmb_Block_named($rt_s(86));
            case 203:
                return nmb_Block_named($rt_s(162));
            case 204:
                return nmb_Block_named($rt_s(163));
            case 205:
                return nmb_Block_named($rt_s(86));
            case 206:
                return nmb_Block_named($rt_s(163));
            case 207:
                return nmb_Block_named($rt_s(86));
            case 208:
                return nmb_Block_named($rt_s(163));
            case 209:
                return nmb_Block_named($rt_s(86));
            case 210:
                return nmb_Block_named($rt_s(163));
            case 211:
                return nmb_Block_named($rt_s(86));
            case 212:
                return nmb_Block_named($rt_s(86));
            case 213:
                return nmb_Block_named($rt_s(86));
            case 214:
                return nmb_Block_named($rt_s(86));
            case 215:
                return nmb_Block_named($rt_s(164));
            case 216:
                return nmb_Block_named($rt_s(86));
            case 217:
                return nmb_Block_named($rt_s(164));
            case 218:
                return nmb_Block_named($rt_s(86));
            case 219:
                return nmb_Block_named($rt_s(165));
            case 220:
                return nmb_Block_named($rt_s(170));
            case 221:
                return nmb_Block_named($rt_s(170));
            case 222:
                return nmb_Block_named($rt_s(170));
            case 223:
                return nmb_Block_named($rt_s(86));
            case 224:
                return nmb_Block_named($rt_s(86));
            case 225:
                return nmb_Block_named($rt_s(86));
            case 226:
                return nmb_Block_named($rt_s(86));
            case 227:
                return nmb_Block_named($rt_s(86));
            case 228:
                return nmb_Block_named($rt_s(86));
            case 229:
                return nmb_Block_named($rt_s(86));
            case 230:
                return nmb_Block_named($rt_s(86));
            case 231:
                return nmb_Block_named($rt_s(86));
            case 232:
                return nmb_Block_named($rt_s(86));
            case 233:
                return nmb_Block_named($rt_s(86));
            case 234:
                return nmb_Block_named($rt_s(86));
            case 235:
                return nmb_Block_named($rt_s(86));
            case 236:
                return nmb_Block_named($rt_s(86));
            case 237:
                return nmb_Block_named($rt_s(86));
            case 238:
                return nmb_Block_named($rt_s(170));
            case 239:
                return nmb_Block_named($rt_s(170));
            case 300:
                return nmb_Block_named($rt_s(86));
            case 301:
                return nmb_Block_named($rt_s(86));
            case 302:
                return nmb_Block_named($rt_s(86));
            case 303:
                return nmb_Block_named($rt_s(86));
            case 304:
                return nmb_Block_named($rt_s(86));
            case 305:
                return nmb_Block_named($rt_s(86));
            case 306:
                return nmb_Block_named($rt_s(86));
            case 307:
                return nmb_Block_named($rt_s(86));
            case 308:
                return nmb_Block_named($rt_s(86));
            case 309:
                return nmb_Block_named($rt_s(86));
            case 310:
                return nmb_Block_named($rt_s(86));
            case 311:
                return nmb_Block_named($rt_s(86));
            case 312:
                return nmb_Block_named($rt_s(86));
            case 313:
                return nmb_Block_named($rt_s(86));
            case 314:
                return nmb_Block_named($rt_s(86));
            case 315:
                return nmb_Block_named($rt_s(86));
            case 316:
                return nmb_Block_named($rt_s(86));
            case 317:
                return nmb_Block_named($rt_s(86));
            case 318:
                return nmb_Block_named($rt_s(86));
            case 319:
                return nmb_Block_named($rt_s(86));
            case 320:
                return nmb_Block_named($rt_s(86));
            case 321:
                return nmb_Block_named($rt_s(86));
            case 322:
                return nmb_Block_named($rt_s(86));
            case 323:
                return nmb_Block_named($rt_s(86));
            case 324:
                return nmb_Block_named($rt_s(86));
            case 325:
                return nmb_Block_named($rt_s(86));
            case 326:
                return nmb_Block_named($rt_s(86));
            case 327:
                return nmb_Block_named($rt_s(86));
            case 328:
                return nmb_Block_named($rt_s(86));
            case 329:
                return nmb_Block_named($rt_s(86));
            default:
                break a;
        }
        return nmb_Block_named($rt_s(86));
    }
    $rt_throw(jl_IllegalArgumentException__init_(jl_StringBuilder_toString(jl_StringBuilder_append0(jl_StringBuilder_append(jl_StringBuilder__init_(), $rt_s(167)), $id))));
},
rs_Support$BiomeCategory = $rt_classWithoutFields(jl_Enum),
rs_Support$BiomeCategory_SNOW = null,
rs_Support$BiomeCategory_COLD = null,
rs_Support$BiomeCategory_HOT = null,
rs_Support$BiomeCategory_WET = null,
rs_Support$BiomeCategory_SMALL = null,
rs_Support$BiomeCategory_TEST = null,
rs_Support$BiomeCategory_$VALUES = null,
rs_Support$BiomeCategory_$callClinit = () => {
    rs_Support$BiomeCategory_$callClinit = $rt_eraseClinit(rs_Support$BiomeCategory);
    rs_Support$BiomeCategory__clinit_();
},
rs_Support$BiomeCategory__init_0 = ($this, var$1, var$2) => {
    rs_Support$BiomeCategory_$callClinit();
    jl_Enum__init_($this, var$1, var$2);
},
rs_Support$BiomeCategory__init_ = (var_0, var_1) => {
    let var_2 = new rs_Support$BiomeCategory();
    rs_Support$BiomeCategory__init_0(var_2, var_0, var_1);
    return var_2;
},
rs_Support$BiomeCategory__clinit_ = () => {
    let var$1, var$2, var$3;
    rs_Support$BiomeCategory_SNOW = rs_Support$BiomeCategory__init_($rt_s(171), 0);
    rs_Support$BiomeCategory_COLD = rs_Support$BiomeCategory__init_($rt_s(172), 1);
    rs_Support$BiomeCategory_HOT = rs_Support$BiomeCategory__init_($rt_s(173), 2);
    rs_Support$BiomeCategory_WET = rs_Support$BiomeCategory__init_($rt_s(174), 3);
    rs_Support$BiomeCategory_SMALL = rs_Support$BiomeCategory__init_($rt_s(175), 4);
    var$1 = rs_Support$BiomeCategory__init_($rt_s(176), 5);
    rs_Support$BiomeCategory_TEST = var$1;
    var$2 = $rt_createArray(rs_Support$BiomeCategory, 6);
    var$3 = var$2.data;
    var$3[0] = rs_Support$BiomeCategory_SNOW;
    var$3[1] = rs_Support$BiomeCategory_COLD;
    var$3[2] = rs_Support$BiomeCategory_HOT;
    var$3[3] = rs_Support$BiomeCategory_WET;
    var$3[4] = rs_Support$BiomeCategory_SMALL;
    var$3[5] = var$1;
    rs_Support$BiomeCategory_$VALUES = var$2;
},
rs_Support$BiomePlacement = $rt_classWithoutFields(jl_Enum),
rs_Support$BiomePlacement_CORE = null,
rs_Support$BiomePlacement_BORDER = null,
rs_Support$BiomePlacement_COLD_BORDER = null,
rs_Support$BiomePlacement_HOT_BORDER = null,
rs_Support$BiomePlacement_VERY_COLD_BORDER = null,
rs_Support$BiomePlacement_VERY_HOT_BORDER = null,
rs_Support$BiomePlacement_LITTORAL = null,
rs_Support$BiomePlacement_SMALL = null,
rs_Support$BiomePlacement_ISLAND = null,
rs_Support$BiomePlacement_SMALL_ISLAND = null,
rs_Support$BiomePlacement_LARGE_ISLAND = null,
rs_Support$BiomePlacement_$VALUES = null,
rs_Support$BiomePlacement_$callClinit = () => {
    rs_Support$BiomePlacement_$callClinit = $rt_eraseClinit(rs_Support$BiomePlacement);
    rs_Support$BiomePlacement__clinit_();
},
rs_Support$BiomePlacement__init_0 = ($this, var$1, var$2) => {
    rs_Support$BiomePlacement_$callClinit();
    jl_Enum__init_($this, var$1, var$2);
},
rs_Support$BiomePlacement__init_ = (var_0, var_1) => {
    let var_2 = new rs_Support$BiomePlacement();
    rs_Support$BiomePlacement__init_0(var_2, var_0, var_1);
    return var_2;
},
rs_Support$BiomePlacement__clinit_ = () => {
    let var$1, var$2, var$3;
    rs_Support$BiomePlacement_CORE = rs_Support$BiomePlacement__init_($rt_s(177), 0);
    rs_Support$BiomePlacement_BORDER = rs_Support$BiomePlacement__init_($rt_s(178), 1);
    rs_Support$BiomePlacement_COLD_BORDER = rs_Support$BiomePlacement__init_($rt_s(179), 2);
    rs_Support$BiomePlacement_HOT_BORDER = rs_Support$BiomePlacement__init_($rt_s(180), 3);
    rs_Support$BiomePlacement_VERY_COLD_BORDER = rs_Support$BiomePlacement__init_($rt_s(181), 4);
    rs_Support$BiomePlacement_VERY_HOT_BORDER = rs_Support$BiomePlacement__init_($rt_s(182), 5);
    rs_Support$BiomePlacement_LITTORAL = rs_Support$BiomePlacement__init_($rt_s(183), 6);
    rs_Support$BiomePlacement_SMALL = rs_Support$BiomePlacement__init_($rt_s(175), 7);
    rs_Support$BiomePlacement_ISLAND = rs_Support$BiomePlacement__init_($rt_s(184), 8);
    rs_Support$BiomePlacement_SMALL_ISLAND = rs_Support$BiomePlacement__init_($rt_s(185), 9);
    var$1 = rs_Support$BiomePlacement__init_($rt_s(186), 10);
    rs_Support$BiomePlacement_LARGE_ISLAND = var$1;
    var$2 = $rt_createArray(rs_Support$BiomePlacement, 11);
    var$3 = var$2.data;
    var$3[0] = rs_Support$BiomePlacement_CORE;
    var$3[1] = rs_Support$BiomePlacement_BORDER;
    var$3[2] = rs_Support$BiomePlacement_COLD_BORDER;
    var$3[3] = rs_Support$BiomePlacement_HOT_BORDER;
    var$3[4] = rs_Support$BiomePlacement_VERY_COLD_BORDER;
    var$3[5] = rs_Support$BiomePlacement_VERY_HOT_BORDER;
    var$3[6] = rs_Support$BiomePlacement_LITTORAL;
    var$3[7] = rs_Support$BiomePlacement_SMALL;
    var$3[8] = rs_Support$BiomePlacement_ISLAND;
    var$3[9] = rs_Support$BiomePlacement_SMALL_ISLAND;
    var$3[10] = var$1;
    rs_Support$BiomePlacement_$VALUES = var$2;
};
function rs_RealisticBiomeSupport() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$customBiome = null;
    a.$terrain18 = null;
    a.$surfaces0 = null;
    a.$surfacesLength = 0;
    a.$edits = null;
    a.$editLength = 0;
}
let rs_RealisticBiomeSupport__init_1 = ($this, $b, $riverbiome, $t, $s, $e) => {
    let var$6;
    var$6 = $s.data;
    rbr_RealisticBiomeBase_$callClinit();
    rbr_RealisticBiomeBase__init_($this, 0, $b, rbr_RealisticBiomeBase_coastDunes, $riverbiome);
    $this.$customBiome = $b;
    $this.$terrain18 = $t;
    $this.$surfaces0 = $s;
    $this.$surfacesLength = var$6.length;
    if ($e === null)
        $this.$editLength = 0;
    else {
        $s = $e.data;
        $this.$edits = $e;
        $this.$editLength = $s.length;
    }
},
rs_RealisticBiomeSupport__init_2 = (var_0, var_1, var_2, var_3, var_4) => {
    let var_5 = new rs_RealisticBiomeSupport();
    rs_RealisticBiomeSupport__init_1(var_5, var_0, var_1, var_2, var_3, var_4);
    return var_5;
},
rs_RealisticBiomeSupport__init_ = ($this, $b, $riverbiome, $t, $s) => {
    let var$5;
    var$5 = $rt_createArray(rs_SurfaceBase, 1);
    var$5.data[0] = $s;
    rs_RealisticBiomeSupport__init_1($this, $b, $riverbiome, $t, var$5, null);
},
rs_RealisticBiomeSupport__init_0 = (var_0, var_1, var_2, var_3) => {
    let var_4 = new rs_RealisticBiomeSupport();
    rs_RealisticBiomeSupport__init_(var_4, var_0, var_1, var_2, var_3);
    return var_4;
},
rs_RealisticBiomeSupport_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return $this.$terrain18.$generateNoise($perlin, $cell, $x, $y, $ocean, $border, $river);
},
rs_RealisticBiomeSupport_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    let $s;
    $s = 0;
    while ($s < $this.$surfacesLength) {
        $this.$surfaces0.data[$s].$paintTerrain($blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
        $s = $s + 1 | 0;
    }
},
rt_TerrainBase = $rt_classWithoutFields(),
rt_TerrainBase__init_ = $this => {
    return;
},
rt_TerrainBase__init_0 = () => {
    let var_0 = new rt_TerrainBase();
    rt_TerrainBase__init_(var_0);
    return var_0;
},
rt_TerrainSmallIsland = $rt_classWithoutFields(rt_TerrainBase),
rt_TerrainSmallIsland_generateNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    let $h, var$9, var$10, $st;
    $border = $x;
    $h = Math.fround(Math.fround($border) / 200.0);
    var$9 = $y;
    $ocean = Math.fround(Math.fround(var$9) / 200.0);
    var$10 = $perlin;
    $h = Math.fround(Math.fround(ru_PerlinNoise_noise2(var$10, $h, $ocean) * 120.0) * $river);
    if ($h < 6.0)
        $h = Math.fround(6.0 + Math.fround(Math.fround($h - 6.0) / 4.5));
    if ($h > 0.0) {
        $river = $h * 1.5;
        $st = Math.fround($river) > 15.0 ? 15.0 : Math.fround($river);
        $h = Math.fround($h + Math.fround(ru_CellNoise_noise($cell, $x / 70.0, $y / 70.0, 1.0) * $st));
    }
    return jl_Math_max(58.0, Math.fround(58.0 + Math.fround(Math.fround(Math.fround($h + Math.fround(ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround($border) / 20.0), Math.fround(Math.fround(var$9) / 20.0)) * 5.0)) + Math.fround(ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround($border) / 12.0), Math.fround(Math.fround(var$9) / 12.0)) * 3.0)) + Math.fround(ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround($border) / 5.0), Math.fround(Math.fround(var$9) / 5.0)) * 1.5))));
};
function rs_SurfaceBase() {
    let a = this; jl_Object.call(a);
    a.$topBlock0 = null;
    a.$fillerBlock0 = null;
}
let rs_SurfaceBase__init_ = ($this, $top, $fill) => {
    $this.$topBlock0 = $top;
    $this.$fillerBlock0 = $fill;
},
rs_SurfaceBase__init_0 = (var_0, var_1) => {
    let var_2 = new rs_SurfaceBase();
    rs_SurfaceBase__init_(var_2, var_0, var_1);
    return var_2;
};
function rs_SurfaceGrassland() {
    let a = this; rs_SurfaceBase.call(a);
    a.$cliffBlock13 = null;
    a.$cliffBlock23 = null;
}
let rs_SurfaceGrassland__init_ = ($this, $top, $filler, $cliff1, $cliff2) => {
    rs_SurfaceBase__init_($this, $top, $filler);
    $this.$cliffBlock13 = $cliff1;
    $this.$cliffBlock23 = $cliff2;
},
rs_SurfaceGrassland__init_0 = (var_0, var_1, var_2, var_3) => {
    let var_4 = new rs_SurfaceGrassland();
    rs_SurfaceGrassland__init_(var_4, var_0, var_1, var_2, var_3);
    return var_4;
},
rs_SurfaceGrassland_paintTerrain = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    let $cliff, $k, $b;
    $cliff = !(ru_CliffCalculator_calc($x, $y, $noise) > 1.399999976158142) ? 0 : 1;
    $k = 255;
    $j = (($y * 16 | 0) + $x | 0) * 256 | 0;
    while ($k > (-1)) {
        $metadata = $blocks.data;
        $i = $j + $k | 0;
        $b = $metadata[$i];
        nmi_Blocks_$callClinit();
        if ($b === nmi_Blocks_air)
            $depth = (-1);
        else if ($b === nmi_Blocks_stone) {
            $depth = $depth + 1 | 0;
            if (!$cliff) {
                if (!$depth && $k > 61)
                    $metadata[$i] = $this.$topBlock0;
                else if ($depth < 4)
                    $metadata[$i] = $this.$fillerBlock0;
            } else if ($depth > (-1) && $depth < 2)
                $metadata[$i] = aw_JavaRandom_nextInt($rand, 3) ? $this.$cliffBlock13 : $this.$cliffBlock23;
            else if ($depth < 10)
                $metadata[$i] = $this.$cliffBlock13;
        }
        $k = $k + (-1) | 0;
    }
};
function rt_TerrainHighland() {
    let a = this; rt_TerrainBase.call(a);
    a.$start = 0.0;
    a.$height2 = 0.0;
    a.$base2 = 0.0;
    a.$width3 = 0.0;
    a.$flatDetailStrength = 0.0;
}
let rt_TerrainHighland__init_1 = ($this, $hillStart, $landHeight, $baseHeight, $hillWidth) => {
    rt_TerrainHighland__init_0($this, $hillStart, $landHeight, $baseHeight, $hillWidth, 1.0);
},
rt_TerrainHighland__init_ = (var_0, var_1, var_2, var_3) => {
    let var_4 = new rt_TerrainHighland();
    rt_TerrainHighland__init_1(var_4, var_0, var_1, var_2, var_3);
    return var_4;
},
rt_TerrainHighland__init_0 = ($this, $hillStart, $landHeight, $baseHeight, $hillWidth, $flatDetailStrength) => {
    $this.$start = $hillStart;
    $this.$height2 = $landHeight;
    $this.$base2 = $baseHeight;
    $this.$width3 = $hillWidth;
    $this.$flatDetailStrength = $flatDetailStrength;
},
rt_TerrainHighland__init_2 = (var_0, var_1, var_2, var_3, var_4) => {
    let var_5 = new rt_TerrainHighland();
    rt_TerrainHighland__init_0(var_5, var_0, var_1, var_2, var_3, var_4);
    return var_5;
},
rt_TerrainHighland_generateNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    let var$8, $detailStrength, var$10, $h, $st, $hillDetail;
    var$8 = $x;
    $detailStrength = Math.fround(Math.fround(var$8) / $this.$width3);
    $ocean = $y;
    $border = Math.fround(Math.fround($ocean) / $this.$width3);
    var$10 = $perlin;
    $h = Math.fround(Math.fround(ru_PerlinNoise_noise2(var$10, $detailStrength, $border) * $this.$height2) * $river);
    $river = $this.$start;
    if ($h < $river)
        $h = Math.fround($river + Math.fround(Math.fround($h - $river) / 4.5));
    if ($h > 0.0) {
        $river = $h * 1.5;
        $st = Math.fround($river) > 15.0 ? 15.0 : Math.fround($river);
        $h = Math.fround($h + Math.fround(ru_CellNoise_noise($cell, $x / 70.0, $y / 70.0, 1.0) * $st));
    }
    $hillDetail = jl_Math_max(0.0, jl_Math_min0(1.0, Math.fround(Math.fround($h - $this.$start) / 15.0)));
    $river = $this.$flatDetailStrength;
    $detailStrength = Math.fround($river + Math.fround(Math.fround(1.0 - $river) * $hillDetail));
    $border = Math.fround(Math.fround(Math.fround($h + Math.fround(Math.fround(ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround(var$8) / 20.0), Math.fround(Math.fround($ocean) / 20.0)) * 5.0) * $detailStrength)) + Math.fround(Math.fround(ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround(var$8) / 12.0), Math.fround(Math.fround($ocean) / 12.0)) * 3.0) * $detailStrength)) + Math.fround(Math.fround(ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround(var$8) / 5.0), Math.fround(Math.fround($ocean) / 5.0))
    * 1.5) * $detailStrength));
    return Math.fround($this.$base2 + $border);
},
rt_TerrainMarsh = $rt_classWithoutFields(rt_TerrainBase),
rt_TerrainMarsh__init_0 = $this => {
    return;
},
rt_TerrainMarsh__init_ = () => {
    let var_0 = new rt_TerrainMarsh();
    rt_TerrainMarsh__init_0(var_0);
    return var_0;
},
rt_TerrainMarsh_generateNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    let var$8;
    $border = $x;
    var$8 = Math.fround(Math.fround($border) / 130.0);
    $river = $y;
    $ocean = Math.fround(Math.fround($river) / 130.0);
    $cell = $perlin;
    var$8 = Math.fround(Math.fround(Math.fround(ru_PerlinNoise_noise2($cell, var$8, $ocean) * 30.0) + Math.fround(ru_PerlinNoise_noise2($cell, Math.fround(Math.fround($border) / 12.0), Math.fround(Math.fround($river) / 12.0)) * 2.0)) + Math.fround(ru_PerlinNoise_noise2($cell, Math.fround(Math.fround($border) / 18.0), Math.fround(Math.fround($river) / 18.0)) * 4.0));
    $ocean = var$8 < 4.0 ? 0.0 : Math.fround(var$8 - 4.0);
    if ($ocean === 0.0)
        $ocean = Math.fround($ocean + Math.fround(ru_PerlinNoise_noise2($cell, Math.fround(Math.fround($border) / 20.0), Math.fround(Math.fround($river) / 20.0)) + ru_PerlinNoise_noise2($cell, Math.fround(Math.fround($border) / 5.0), Math.fround(Math.fround($river) / 5.0))));
    return Math.fround(62.0 + $ocean);
},
cmfc_Loader = $rt_classWithoutFields(),
cmfc_Loader_isModLoaded = $name => {
    return !jl_String_equals($name, $rt_s(53)) && !jl_String_equals($name, $rt_s(54)) ? 0 : 1;
},
rs_SupportBOP = $rt_classWithoutFields(),
rs_SupportBOP_init = () => {
    let $borealForest, $tundra, var$3, var$4, var$5, var$6, var$7, var$8, var$9;
    bac_BOPCBiomes_$callClinit();
    rs_Support_lavaCaveMarkerBiome = bac_BOPCBiomes_phantasmagoricInferno;
    bac_BOPCBlocks_$callClinit();
    rs_Support_lavaCaveSmolderingGrass = bac_BOPCBlocks_bopGrass;
    $borealForest = bac_BOPCBiomes_kelpForest;
    if ($borealForest !== null)
        rs_Support_oceanShallowKelp = rbro_RealisticBiomeBOPOcean__init_($borealForest, $rt_s(187));
    $borealForest = bac_BOPCBiomes_coralReef;
    if ($borealForest !== null)
        rs_Support_oceanShallowCoral = rbro_RealisticBiomeBOPOcean__init_($borealForest, $rt_s(188));
    rs_Support_volcanoIsland = rbro_RealisticBiomeIslandVolcano__init_(bac_BOPCBiomes_volcano, bac_BOPCBlocks_ash, bac_BOPCBlocks_ashStone);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_bambooForest;
    var$3 = ra_RWGBiomes_baseRiverWet;
    var$4 = rt_TerrainSwampMountain__init_(135.0, 300.0);
    var$5 = new rs_SurfaceMountainStone;
    var$6 = bac_BOPCBiomes_bambooForest;
    rs_SurfaceMountainStone__init_(var$5, var$6.$topBlock, var$6.$fillerBlock, 0, null, 0.949999988079071);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$5);
    rs_Support$BiomeCategory_$callClinit();
    rs_Support_addBiome0($borealForest, rs_Support$BiomeCategory_WET);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_bayou;
    var$3 = ra_RWGBiomes_baseRiverWet;
    var$4 = rt_TerrainSwampRiver__init_();
    var$6 = new rs_SurfaceGrassland;
    var$5 = bac_BOPCBiomes_bayou;
    var$7 = var$5.$topBlock;
    var$5 = var$5.$fillerBlock;
    nmi_Blocks_$callClinit();
    rs_SurfaceGrassland__init_(var$6, var$7, var$5, nmi_Blocks_stone, nmi_Blocks_cobblestone);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    $tundra = rs_Support$BiomeCategory_WET;
    rs_Support$BiomePlacement_$callClinit();
    rs_Support_addBiome($borealForest, $tundra, rs_Support$BiomePlacement_LITTORAL);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_bog;
    var$3 = ra_RWGBiomes_baseRiverHot;
    var$4 = rt_TerrainMarsh__init_();
    var$6 = new rs_SurfaceGrassland;
    var$5 = bac_BOPCBiomes_bog;
    rs_SurfaceGrassland__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, nmi_Blocks_stone, nmi_Blocks_cobblestone);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome0($borealForest, rs_Support$BiomeCategory_HOT);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_borealForest;
    var$3 = ra_RWGBiomes_baseRiverCold;
    var$4 = rt_TerrainMountainSpikes__init_();
    var$6 = new rs_SurfaceMountainSnow;
    var$7 = bac_BOPCBiomes_borealForest;
    rs_SurfaceMountainSnow__init_1(var$6, var$7.$topBlock, var$7.$fillerBlock, 1, nmi_Blocks_sand, 0.44999998807907104, 1.5, 60.0, 65.0, 0.4000000059604645, 130.0, 50.0, 1.5);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome($borealForest, rs_Support$BiomeCategory_SNOW, rs_Support$BiomePlacement_HOT_BORDER);
    rs_Support_addBiome($borealForest, rs_Support$BiomeCategory_SNOW, rs_Support$BiomePlacement_VERY_HOT_BORDER);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_brushland;
    var$3 = ra_RWGBiomes_baseRiverHot;
    var$4 = rt_TerrainGrasslandHills__init_(90.0, 180.0, 13.0, 100.0, 38.0, 260.0, 71.0);
    var$6 = new rs_SurfaceGrasslandMix1;
    var$5 = bac_BOPCBiomes_brushland;
    rs_SurfaceGrasslandMix1__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, nmi_Blocks_sand, nmi_Blocks_stone, nmi_Blocks_cobblestone, 13.0, 0.27000001072883606);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome0($borealForest, rs_Support$BiomeCategory_HOT);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_brushland;
    var$3 = ra_RWGBiomes_baseRiverOasis;
    var$4 = rt_TerrainDuneValley__init_(300.0);
    var$8 = $rt_createArray(rs_SurfaceBase, 2);
    var$9 = var$8.data;
    var$6 = new rs_SurfaceDuneValley;
    var$5 = bac_BOPCBiomes_brushland;
    rs_SurfaceDuneValley__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, 300.0, 0, 1);
    var$9[0] = var$6;
    var$9[1] = rsr_SurfaceRiverOasis__init_();
    var$9 = $rt_createArray(rse_EditBase, 1);
    var$9.data[0] = rse_EditRiverOasis__init_();
    rs_RealisticBiomeSupport__init_1($borealForest, $tundra, var$3, var$4, var$8, var$9);
    rs_Support_addBiome0($borealForest, rs_Support$BiomeCategory_HOT);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_canyon;
    var$3 = ra_RWGBiomes_baseRiverHot;
    var$4 = rt_TerrainCanyon__init_(1, 35.0, 160.0, 60.0, 40.0, 69.0);
    var$6 = new rs_SurfaceCanyon;
    var$5 = bac_BOPCBiomes_canyon;
    rs_SurfaceCanyon__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, 0, 0);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome0($borealForest, rs_Support$BiomeCategory_HOT);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_chaparral;
    var$3 = ra_RWGBiomes_baseRiverHot;
    var$4 = rt_TerrainGrasslandHills__init_(90.0, 180.0, 13.0, 100.0, 38.0, 260.0, 71.0);
    var$6 = new rs_SurfaceGrasslandMix1;
    var$5 = bac_BOPCBiomes_chaparral;
    rs_SurfaceGrasslandMix1__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, nmi_Blocks_sand, nmi_Blocks_stone, nmi_Blocks_cobblestone, 26.0, 0.3499999940395355);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome($borealForest, rs_Support$BiomeCategory_HOT, rs_Support$BiomePlacement_COLD_BORDER);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_cherryBlossomGrove;
    var$3 = ra_RWGBiomes_baseRiverTemperate;
    var$4 = rt_TerrainHighland__init_(6.0, 120.0, 65.0, 200.0);
    var$6 = new rs_SurfaceMountainStone;
    var$5 = bac_BOPCBiomes_borealForest;
    rs_SurfaceMountainStone__init_0(var$6, var$5.$topBlock, var$5.$fillerBlock, 1, nmi_Blocks_sand, 0.44999998807907104, 1.5, 60.0, 65.0, 1.5);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome0($borealForest, rs_Support$BiomeCategory_COLD);
    rs_Support_addBiome0(rs_RealisticBiomeSupport__init_0(bac_BOPCBiomes_coniferousForest, ra_RWGBiomes_baseRiverCold, rt_TerrainMountainRiver__init_(), rs_SurfaceMountainSnow__init_(nmi_Blocks_grass, nmi_Blocks_dirt, 0, null, 0.44999998807907104)), rs_Support$BiomeCategory_COLD);
    rs_Support_addBiome(rs_RealisticBiomeSupport__init_0(bac_BOPCBiomes_snowyConiferousForest, ra_RWGBiomes_baseRiverIce, rt_TerrainMountainRiver__init_(), rs_SurfaceMountainSnow__init_2(nmi_Blocks_grass, nmi_Blocks_dirt, 0, null, 0.44999998807907104, 1.5, 50.0, 60.0, 0.4000000059604645, 100.0, 50.0, 1.5)), rs_Support$BiomeCategory_SNOW, rs_Support$BiomePlacement_HOT_BORDER);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_deadForest;
    var$3 = ra_RWGBiomes_baseRiverTemperate;
    var$4 = rt_TerrainGrasslandHills__init_(50.0, 180.0, 13.0, 100.0, 28.0, 260.0, 70.0);
    var$6 = new rs_SurfaceGrassland;
    var$5 = bac_BOPCBiomes_deadForest;
    rs_SurfaceGrassland__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, nmi_Blocks_stone, nmi_Blocks_cobblestone);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome0($borealForest, rs_Support$BiomeCategory_COLD);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_deadSwamp;
    var$3 = ra_RWGBiomes_baseRiverWet;
    var$4 = rt_TerrainMarsh__init_();
    var$6 = new rs_SurfaceGrassland;
    var$5 = bac_BOPCBiomes_deadSwamp;
    rs_SurfaceGrassland__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, nmi_Blocks_stone, nmi_Blocks_cobblestone);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome($borealForest, rs_Support$BiomeCategory_WET, rs_Support$BiomePlacement_LITTORAL);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_deciduousForest;
    var$3 = ra_RWGBiomes_baseRiverHot;
    var$4 = rt_TerrainHighland__init_(0.0, 140.0, 68.0, 200.0);
    var$6 = new rs_SurfaceGrassland;
    var$5 = bac_BOPCBiomes_deciduousForest;
    rs_SurfaceGrassland__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, nmi_Blocks_stone, nmi_Blocks_cobblestone);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome0($borealForest, rs_Support$BiomeCategory_HOT);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_eucalyptusForest;
    var$3 = ra_RWGBiomes_baseRiverWet;
    var$4 = rt_TerrainSwampMountain__init_(135.0, 300.0);
    var$6 = new rs_SurfaceMountainStone;
    var$5 = bac_BOPCBiomes_eucalyptusForest;
    rs_SurfaceMountainStone__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, 0, null, 0.949999988079071);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome0($borealForest, rs_Support$BiomeCategory_WET);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_fen;
    var$3 = ra_RWGBiomes_baseRiverHot;
    var$4 = rt_TerrainHighland__init_(0.0, 140.0, 68.0, 200.0);
    var$6 = new rs_SurfaceGrassland;
    var$5 = bac_BOPCBiomes_fen;
    rs_SurfaceGrassland__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, nmi_Blocks_stone, nmi_Blocks_cobblestone);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome0($borealForest, rs_Support$BiomeCategory_HOT);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_flowerField;
    var$3 = ra_RWGBiomes_baseRiverTemperate;
    var$4 = rt_TerrainMarsh__init_();
    var$6 = new rs_SurfaceGrassland;
    var$5 = bac_BOPCBiomes_flowerField;
    rs_SurfaceGrassland__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, nmi_Blocks_stone, nmi_Blocks_cobblestone);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome(rbr_RealisticBiomeBase_setDisplayName($borealForest, $rt_s(189)), rs_Support$BiomeCategory_COLD, rs_Support$BiomePlacement_SMALL);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_frostForest;
    var$3 = ra_RWGBiomes_baseRiverIce;
    var$4 = rt_TerrainHighland__init_(0.0, 140.0, 68.0, 200.0);
    var$6 = new rs_SurfaceGrassland;
    var$5 = bac_BOPCBiomes_frostForest;
    rs_SurfaceGrassland__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, nmi_Blocks_stone, nmi_Blocks_cobblestone);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome0($borealForest, rs_Support$BiomeCategory_SNOW);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_fungiForest;
    var$3 = ra_RWGBiomes_baseRiverWet;
    var$4 = rt_TerrainSwampMountain__init_(135.0, 300.0);
    var$6 = new rs_SurfaceMountainStone;
    var$5 = bac_BOPCBiomes_fungiForest;
    rs_SurfaceMountainStone__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, 0, null, 0.949999988079071);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome0($borealForest, rs_Support$BiomeCategory_WET);
    rs_Support_addBiome(rbr_RealisticBiomeBase_setDisplayName(rbrs_RealisticBiomeFungiCanyonIsland__init_(bac_BOPCBiomes_fungiForest, bac_BOPCBiomes_marsh), $rt_s(190)), rs_Support$BiomeCategory_WET, rs_Support$BiomePlacement_LARGE_ISLAND);
    rs_Support_addBiome0(rbr_RealisticBiomeBase_setDisplayName(rbrs_RealisticBiomeFungiCanyonIsland__init_(bac_BOPCBiomes_fungiForest, bac_BOPCBiomes_marsh), $rt_s(128)), rs_Support$BiomeCategory_WET);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_garden;
    var$3 = ra_RWGBiomes_baseRiverTemperate;
    var$4 = rt_TerrainMountainSpikes__init_();
    var$6 = new rs_SurfaceMountainSnow;
    var$5 = bac_BOPCBiomes_garden;
    rs_SurfaceMountainSnow__init_1(var$6, var$5.$topBlock, var$5.$fillerBlock, 1, nmi_Blocks_sand, 0.44999998807907104, 1.5, 60.0, 65.0, 0.4000000059604645, 130.0, 50.0, 1.5);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome($borealForest, rs_Support$BiomeCategory_COLD, rs_Support$BiomePlacement_SMALL_ISLAND);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_grove;
    var$3 = ra_RWGBiomes_baseRiverTemperate;
    var$4 = rt_TerrainHighland__init_2(0.0, 140.0, 68.0, 200.0, 0.30000001192092896);
    var$6 = new rs_SurfaceGrassland;
    var$5 = bac_BOPCBiomes_grove;
    rs_SurfaceGrassland__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, nmi_Blocks_stone, nmi_Blocks_cobblestone);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome0($borealForest, rs_Support$BiomeCategory_COLD);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_heathland;
    var$3 = ra_RWGBiomes_baseRiverOasis;
    var$4 = rt_TerrainDuneValley__init_(300.0);
    var$8 = $rt_createArray(rs_SurfaceBase, 2);
    var$9 = var$8.data;
    var$6 = new rs_SurfaceDuneValley;
    var$5 = bac_BOPCBiomes_brushland;
    rs_SurfaceDuneValley__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, 300.0, 0, 1);
    var$9[0] = var$6;
    var$9[1] = rsr_SurfaceRiverOasis__init_();
    var$9 = $rt_createArray(rse_EditBase, 1);
    var$9.data[0] = rse_EditRiverOasis__init_();
    rs_RealisticBiomeSupport__init_1($borealForest, $tundra, var$3, var$4, var$8, var$9);
    rs_Support_addBiome0($borealForest, rs_Support$BiomeCategory_HOT);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_highland;
    var$3 = ra_RWGBiomes_baseRiverTemperate;
    var$4 = rt_TerrainHighland__init_(0.0, 140.0, 68.0, 150.0);
    var$6 = new rs_SurfaceMountainStone;
    var$5 = bac_BOPCBiomes_highland;
    rs_SurfaceMountainStone__init_0(var$6, var$5.$topBlock, var$5.$fillerBlock, 0, null, 1.0, 1.5, 85.0, 20.0, 4.0);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome0($borealForest, rs_Support$BiomeCategory_COLD);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_jadeCliffs;
    var$3 = ra_RWGBiomes_baseRiverHot;
    var$4 = rt_TerrainHilly__init_(230.0, 120.0, 0.0);
    var$6 = new rs_SurfaceMountainStone;
    var$5 = bac_BOPCBiomes_jadeCliffs;
    rs_SurfaceMountainStone__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, 0, null, 0.949999988079071);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome($borealForest, rs_Support$BiomeCategory_COLD, rs_Support$BiomePlacement_HOT_BORDER);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_jadeCliffs;
    var$3 = ra_RWGBiomes_baseRiverHot;
    var$4 = rt_TerrainHilly__init_(230.0, 120.0, 0.0);
    var$6 = new rs_SurfaceMountainStone;
    var$5 = bac_BOPCBiomes_jadeCliffs;
    rs_SurfaceMountainStone__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, 0, null, 0.949999988079071);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome0(rbr_RealisticBiomeBase_setDisplayName($borealForest, $rt_s(191)), rs_Support$BiomeCategory_COLD);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_landOfLakesMarsh;
    var$3 = ra_RWGBiomes_baseRiverWet;
    var$4 = rt_TerrainGrasslandHills__init_(90.0, 180.0, 13.0, 100.0, 38.0, 260.0, 71.0);
    var$6 = new rs_SurfaceGrassland;
    var$5 = bac_BOPCBiomes_landOfLakesMarsh;
    rs_SurfaceGrassland__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, nmi_Blocks_stone, nmi_Blocks_cobblestone);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome($borealForest, rs_Support$BiomeCategory_HOT, rs_Support$BiomePlacement_HOT_BORDER);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_lavenderFields;
    var$3 = ra_RWGBiomes_baseRiverTemperate;
    var$4 = rt_TerrainMountainSpikes__init_();
    var$6 = new rs_SurfaceMountainStone;
    var$5 = bac_BOPCBiomes_lavenderFields;
    rs_SurfaceMountainStone__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, 0, null, 1.2000000476837158);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome0($borealForest, rs_Support$BiomeCategory_COLD);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_lushDesert;
    var$3 = ra_RWGBiomes_baseRiverHot;
    var$4 = rt_TerrainGrasslandHills__init_(90.0, 180.0, 13.0, 100.0, 38.0, 260.0, 71.0);
    var$6 = new rs_SurfaceGrassland;
    var$5 = bac_BOPCBiomes_lushDesert;
    rs_SurfaceGrassland__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, nmi_Blocks_stone, nmi_Blocks_cobblestone);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome0($borealForest, rs_Support$BiomeCategory_HOT);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_lushSwamp;
    var$3 = ra_RWGBiomes_baseRiverWet;
    var$4 = rt_TerrainSwampRiver__init_();
    var$6 = new rs_SurfaceGrassland;
    var$5 = bac_BOPCBiomes_lushSwamp;
    rs_SurfaceGrassland__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, nmi_Blocks_stone, nmi_Blocks_cobblestone);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome($borealForest, rs_Support$BiomeCategory_WET, rs_Support$BiomePlacement_LITTORAL);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_mapleWoods;
    var$3 = ra_RWGBiomes_baseRiverTemperate;
    var$4 = rt_TerrainHighland__init_(0.0, 140.0, 68.0, 200.0);
    var$6 = new rs_SurfaceGrassland;
    var$5 = bac_BOPCBiomes_mapleWoods;
    rs_SurfaceGrassland__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, nmi_Blocks_stone, nmi_Blocks_cobblestone);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome0($borealForest, rs_Support$BiomeCategory_COLD);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_mangrove;
    var$3 = ra_RWGBiomes_baseRiverWet;
    var$4 = rt_TerrainSwampRiver__init_();
    var$6 = new rs_SurfaceGrassland;
    var$5 = bac_BOPCBiomes_mangrove;
    rs_SurfaceGrassland__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, nmi_Blocks_stone, nmi_Blocks_cobblestone);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome($borealForest, rs_Support$BiomeCategory_WET, rs_Support$BiomePlacement_LITTORAL);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_meadow;
    var$3 = ra_RWGBiomes_baseRiverTemperate;
    var$4 = rt_TerrainMountainSpikes__init_();
    var$6 = new rs_SurfaceMountainStone;
    var$5 = bac_BOPCBiomes_meadow;
    rs_SurfaceMountainStone__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, 0, null, 1.2000000476837158);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome($borealForest, rs_Support$BiomeCategory_COLD, rs_Support$BiomePlacement_COLD_BORDER);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_garden;
    var$3 = ra_RWGBiomes_baseRiverWet;
    var$4 = rt_TerrainMountainRiver__init_();
    var$6 = new rs_SurfaceGrassland;
    var$5 = bac_BOPCBiomes_garden;
    rs_SurfaceGrassland__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, nmi_Blocks_stone, nmi_Blocks_cobblestone);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome0($borealForest, rs_Support$BiomeCategory_WET);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_mountain;
    var$3 = ra_RWGBiomes_baseRiverHot;
    var$4 = rt_TerrainMountainRiver__init_();
    var$6 = new rs_SurfaceMountainStone;
    var$5 = bac_BOPCBiomes_mountain;
    rs_SurfaceMountainStone__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, 1, nmi_Blocks_sand, 0.75);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome0($borealForest, rs_Support$BiomeCategory_HOT);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_ominousWoods;
    var$3 = ra_RWGBiomes_baseRiverCold;
    var$4 = rt_TerrainHilly__init_(230.0, 120.0, 0.0);
    var$6 = new rs_SurfaceGrassland;
    var$5 = bac_BOPCBiomes_ominousWoods;
    rs_SurfaceGrassland__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, nmi_Blocks_stone, nmi_Blocks_cobblestone);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome($borealForest, rs_Support$BiomeCategory_SNOW, rs_Support$BiomePlacement_SMALL_ISLAND);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_outback;
    var$3 = ra_RWGBiomes_baseRiverOasis;
    var$4 = rt_TerrainDuneValley__init_(300.0);
    var$8 = $rt_createArray(rs_SurfaceBase, 2);
    var$9 = var$8.data;
    var$6 = new rs_SurfaceDuneValley;
    var$5 = bac_BOPCBiomes_outback;
    rs_SurfaceDuneValley__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, 300.0, 0, 0);
    var$9[0] = var$6;
    var$9[1] = rsr_SurfaceRiverOasis__init_();
    var$9 = $rt_createArray(rse_EditBase, 1);
    var$9.data[0] = rse_EditRiverOasis__init_();
    rs_RealisticBiomeSupport__init_1($borealForest, $tundra, var$3, var$4, var$8, var$9);
    rs_Support_addBiome0($borealForest, rs_Support$BiomeCategory_HOT);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_prairie;
    var$3 = ra_RWGBiomes_baseRiverHot;
    var$4 = rt_TerrainGrasslandHills__init_(90.0, 180.0, 13.0, 100.0, 38.0, 260.0, 71.0);
    var$6 = new rs_SurfaceGrassland;
    var$5 = bac_BOPCBiomes_prairie;
    rs_SurfaceGrassland__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, nmi_Blocks_stone, nmi_Blocks_cobblestone);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome0($borealForest, rs_Support$BiomeCategory_HOT);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_rainforest;
    var$3 = ra_RWGBiomes_baseRiverWet;
    var$4 = rt_TerrainSwampMountain__init_(120.0, 300.0);
    var$6 = new rs_SurfaceMountainStone;
    var$5 = bac_BOPCBiomes_rainforest;
    rs_SurfaceMountainStone__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, 0, null, 1.2999999523162842);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome($borealForest, rs_Support$BiomeCategory_WET, rs_Support$BiomePlacement_COLD_BORDER);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_quagmire;
    var$3 = ra_RWGBiomes_baseRiverWet;
    var$4 = rt_TerrainMarsh__init_();
    var$6 = new rs_SurfaceGrassland;
    var$5 = bac_BOPCBiomes_quagmire;
    rs_SurfaceGrassland__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, nmi_Blocks_stone, nmi_Blocks_cobblestone);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome($borealForest, rs_Support$BiomeCategory_WET, rs_Support$BiomePlacement_SMALL);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_redwoodForest;
    var$3 = ra_RWGBiomes_baseRiverTemperate;
    var$4 = rt_TerrainGrasslandHills__init_(80.0, 180.0, 13.0, 100.0, 38.0, 260.0, 71.0);
    var$6 = new rs_SurfaceMountainStone;
    var$5 = bac_BOPCBiomes_redwoodForest;
    rs_SurfaceMountainStone__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, 0, null, 0.4000000059604645);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome0($borealForest, rs_Support$BiomeCategory_COLD);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_sacredSprings;
    var$3 = ra_RWGBiomes_baseRiverWet;
    var$4 = rt_TerrainHighland__init_(0.0, 120.0, 68.0, 200.0);
    var$6 = new rs_SurfaceGrassland;
    var$5 = bac_BOPCBiomes_sacredSprings;
    rs_SurfaceGrassland__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, nmi_Blocks_stone, nmi_Blocks_cobblestone);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome0($borealForest, rs_Support$BiomeCategory_WET);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_seasonalForest;
    var$3 = ra_RWGBiomes_baseRiverTemperate;
    var$4 = rt_TerrainHighland__init_(0.0, 140.0, 68.0, 200.0);
    var$6 = new rs_SurfaceGrassland;
    var$5 = bac_BOPCBiomes_seasonalForest;
    rs_SurfaceGrassland__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, nmi_Blocks_stone, nmi_Blocks_cobblestone);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome0($borealForest, rs_Support$BiomeCategory_COLD);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_shield;
    var$3 = ra_RWGBiomes_baseRiverCold;
    var$4 = rt_TerrainGrasslandHills__init_(90.0, 180.0, 13.0, 100.0, 38.0, 260.0, 71.0);
    var$6 = new rs_SurfaceGrassland;
    var$5 = bac_BOPCBiomes_shield;
    rs_SurfaceGrassland__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, nmi_Blocks_stone, nmi_Blocks_cobblestone);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome0($borealForest, rs_Support$BiomeCategory_COLD);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_shrubland;
    var$3 = ra_RWGBiomes_baseRiverHot;
    var$4 = rt_TerrainGrasslandHills__init_(90.0, 180.0, 13.0, 100.0, 38.0, 260.0, 71.0);
    var$6 = new rs_SurfaceGrassland;
    var$5 = bac_BOPCBiomes_shrubland;
    rs_SurfaceGrassland__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, nmi_Blocks_stone, nmi_Blocks_cobblestone);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome0($borealForest, rs_Support$BiomeCategory_HOT);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_sludgepit;
    var$3 = ra_RWGBiomes_baseRiverWet;
    var$4 = rt_TerrainMarsh__init_();
    var$6 = new rs_SurfaceGrassland;
    var$5 = bac_BOPCBiomes_sludgepit;
    rs_SurfaceGrassland__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, nmi_Blocks_stone, nmi_Blocks_cobblestone);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome($borealForest, rs_Support$BiomeCategory_WET, rs_Support$BiomePlacement_LITTORAL);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_temperateRainforest;
    var$3 = ra_RWGBiomes_baseRiverWet;
    var$4 = rt_TerrainMountainRiver__init_();
    var$6 = new rs_SurfaceMountainStone;
    var$5 = bac_BOPCBiomes_temperateRainforest;
    rs_SurfaceMountainStone__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, 0, null, 0.44999998807907104);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome($borealForest, rs_Support$BiomeCategory_COLD, rs_Support$BiomePlacement_HOT_BORDER);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_tropicalRainforest;
    var$3 = ra_RWGBiomes_baseRiverWet;
    var$4 = rt_TerrainHighland__init_(0.0, 140.0, 68.0, 200.0);
    var$6 = new rs_SurfaceGrassland;
    var$5 = bac_BOPCBiomes_tropicalRainforest;
    rs_SurfaceGrassland__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, nmi_Blocks_stone, nmi_Blocks_cobblestone);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome($borealForest, rs_Support$BiomeCategory_WET, rs_Support$BiomePlacement_COLD_BORDER);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_tropics;
    var$3 = ra_RWGBiomes_baseRiverWet;
    var$4 = rt_TerrainMarsh__init_();
    var$6 = new rs_SurfaceGrassland;
    var$5 = bac_BOPCBiomes_tropics;
    rs_SurfaceGrassland__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, nmi_Blocks_stone, nmi_Blocks_cobblestone);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome($borealForest, rs_Support$BiomeCategory_WET, rs_Support$BiomePlacement_LITTORAL);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_tropics;
    var$3 = ra_RWGBiomes_baseRiverWet;
    var$4 = rt_TerrainMarsh__init_();
    var$6 = new rs_SurfaceGrassland;
    var$5 = bac_BOPCBiomes_tropics;
    rs_SurfaceGrassland__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, nmi_Blocks_stone, nmi_Blocks_cobblestone);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome($borealForest, rs_Support$BiomeCategory_WET, rs_Support$BiomePlacement_SMALL_ISLAND);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_tropics;
    var$3 = ra_RWGBiomes_baseRiverHot;
    var$4 = rt_TerrainMarsh__init_();
    var$6 = new rs_SurfaceGrassland;
    var$5 = bac_BOPCBiomes_tropics;
    rs_SurfaceGrassland__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, nmi_Blocks_stone, nmi_Blocks_cobblestone);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome($borealForest, rs_Support$BiomeCategory_HOT, rs_Support$BiomePlacement_SMALL_ISLAND);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_tropics;
    var$3 = ra_RWGBiomes_baseRiverHot;
    var$4 = rt_TerrainMarsh__init_();
    var$6 = new rs_SurfaceGrassland;
    var$5 = bac_BOPCBiomes_tropics;
    rs_SurfaceGrassland__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, nmi_Blocks_stone, nmi_Blocks_cobblestone);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome($borealForest, rs_Support$BiomeCategory_HOT, rs_Support$BiomePlacement_SMALL);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_oasis;
    var$3 = ra_RWGBiomes_baseRiverHot;
    var$4 = rt_TerrainMarsh__init_();
    var$6 = new rs_SurfaceGrassland;
    var$5 = bac_BOPCBiomes_oasis;
    rs_SurfaceGrassland__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, nmi_Blocks_stone, nmi_Blocks_cobblestone);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome($borealForest, rs_Support$BiomeCategory_HOT, rs_Support$BiomePlacement_SMALL);
    $tundra = new rs_RealisticBiomeSupport;
    $borealForest = bac_BOPCBiomes_tundra;
    var$3 = ra_RWGBiomes_baseRiverIce;
    var$4 = rt_TerrainGrasslandHills__init_(90.0, 180.0, 13.0, 100.0, 38.0, 260.0, 71.0);
    var$6 = new rs_SurfaceGrassland;
    var$5 = bac_BOPCBiomes_tundra;
    rs_SurfaceGrassland__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, nmi_Blocks_stone, nmi_Blocks_cobblestone);
    rs_RealisticBiomeSupport__init_($tundra, $borealForest, var$3, var$4, var$6);
    rs_Support_addBiome($tundra, rs_Support$BiomeCategory_SNOW, rs_Support$BiomePlacement_HOT_BORDER);
    rs_Support_addBiome($tundra, rs_Support$BiomeCategory_SNOW, rs_Support$BiomePlacement_VERY_HOT_BORDER);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_wetland;
    var$3 = ra_RWGBiomes_baseRiverCold;
    var$4 = rt_TerrainMarsh__init_();
    var$6 = new rs_SurfaceGrassland;
    var$5 = bac_BOPCBiomes_wetland;
    rs_SurfaceGrassland__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, nmi_Blocks_stone, nmi_Blocks_cobblestone);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome0($borealForest, rs_Support$BiomeCategory_COLD);
    $borealForest = new rs_RealisticBiomeSupport;
    $tundra = bac_BOPCBiomes_woodland;
    var$3 = ra_RWGBiomes_baseRiverTemperate;
    var$4 = rt_TerrainHighland__init_(0.0, 140.0, 68.0, 200.0);
    var$6 = new rs_SurfaceGrassland;
    var$5 = bac_BOPCBiomes_woodland;
    rs_SurfaceGrassland__init_(var$6, var$5.$topBlock, var$5.$fillerBlock, nmi_Blocks_stone, nmi_Blocks_cobblestone);
    rs_RealisticBiomeSupport__init_($borealForest, $tundra, var$3, var$4, var$6);
    rs_Support_addBiome0($borealForest, rs_Support$BiomeCategory_COLD);
},
rs_SupportTC = $rt_classWithoutFields(),
jnc_Charset = $rt_classWithoutFields(),
ju_Comparator$NaturalOrder = $rt_classWithoutFields(),
ju_Comparator$NaturalOrder_INSTANCE = null,
ju_Comparator$NaturalOrder_$callClinit = () => {
    ju_Comparator$NaturalOrder_$callClinit = $rt_eraseClinit(ju_Comparator$NaturalOrder);
    ju_Comparator$NaturalOrder__clinit_();
},
ju_Comparator$NaturalOrder_compare = ($this, $o1, $o2) => {
    let var$3, var$4;
    $o1 = $o1;
    $o2 = $o2;
    var$3 = $o1.$value0;
    var$4 = $o2.$value0;
    jl_Integer_$callClinit();
    return $rt_compare(var$3, var$4);
},
ju_Comparator$NaturalOrder__clinit_ = () => {
    let var$1;
    var$1 = new ju_Comparator$NaturalOrder;
    ju_Comparator$NaturalOrder_$callClinit();
    ju_Comparator$NaturalOrder_INSTANCE = var$1;
};
function rs_SurfaceMountainSnow() {
    let a = this; rs_SurfaceBase.call(a);
    a.$beach2 = 0;
    a.$beachBlock3 = null;
    a.$min2 = 0.0;
    a.$sCliff0 = 0.0;
    a.$sHeight1 = 0.0;
    a.$sStrength0 = 0.0;
    a.$iCliff = 0.0;
    a.$iHeight = 0.0;
    a.$iStrength = 0.0;
    a.$cCliff = 0.0;
}
let rs_SurfaceMountainSnow__init_0 = ($this, $top, $fill, $genBeach, $genBeachBlock, $minCliff) => {
    rs_SurfaceBase__init_($this, $top, $fill);
    $this.$sCliff0 = 1.5;
    $this.$sHeight1 = 60.0;
    $this.$sStrength0 = 65.0;
    $this.$iCliff = 0.30000001192092896;
    $this.$iHeight = 100.0;
    $this.$iStrength = 50.0;
    $this.$cCliff = 1.5;
    $this.$beach2 = $genBeach;
    $this.$beachBlock3 = $genBeachBlock;
    $this.$min2 = $minCliff;
},
rs_SurfaceMountainSnow__init_ = (var_0, var_1, var_2, var_3, var_4) => {
    let var_5 = new rs_SurfaceMountainSnow();
    rs_SurfaceMountainSnow__init_0(var_5, var_0, var_1, var_2, var_3, var_4);
    return var_5;
},
rs_SurfaceMountainSnow__init_1 = ($this, $top, $fill, $genBeach, $genBeachBlock, $minCliff, $stoneCliff, $stoneHeight, $stoneStrength, $snowCliff, $snowHeight, $snowStrength, $clayCliff) => {
    rs_SurfaceMountainSnow__init_0($this, $top, $fill, $genBeach, $genBeachBlock, $minCliff);
    $this.$sCliff0 = $stoneCliff;
    $this.$sHeight1 = $stoneHeight;
    $this.$sStrength0 = $stoneStrength;
    $this.$iCliff = $snowCliff;
    $this.$iHeight = $snowHeight;
    $this.$iStrength = $snowStrength;
    $this.$cCliff = $clayCliff;
},
rs_SurfaceMountainSnow__init_2 = (var_0, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11) => {
    let var_12 = new rs_SurfaceMountainSnow();
    rs_SurfaceMountainSnow__init_1(var_12, var_0, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11);
    return var_12;
},
rs_SurfaceMountainSnow_paintTerrain = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    let $c, $cliff, $gravel, $k, var$19, var$20, $b, var$22, var$23, var$24, $p;
    $c = ru_CliffCalculator_calc($x, $y, $noise);
    $cliff = 0;
    $gravel = 0;
    $k = 255;
    $x = (($y * 16 | 0) + $x | 0) * 256 | 0;
    var$19 = $i;
    var$20 = $j;
    while ($k > (-1)) {
        $base = $blocks.data;
        $i = $x + $k | 0;
        $b = $base[$i];
        nmi_Blocks_$callClinit();
        if ($b === nmi_Blocks_air)
            $depth = (-1);
        else {
            $world = nmi_Blocks_stone;
            if ($b === $world) {
                $depth = $depth + 1 | 0;
                if (!$depth) {
                    $y = $rt_compare($k, 63);
                    if ($y < 0 && $this.$beach2)
                        $gravel = 1;
                    var$22 = Math.fround(Math.fround(var$19) / 8.0);
                    var$23 = Math.fround(Math.fround(var$20) / 8.0);
                    var$24 = $k;
                    $river = Math.fround(Math.fround(var$24) / 8.0);
                    $p = Math.fround(ru_PerlinNoise_noise3($perlin, var$22, var$23, $river) * 0.5);
                    if ($c > $this.$min2 && $c > Math.fround(Math.fround($this.$sCliff0 - Math.fround(Math.fround(Math.fround(var$24) - $this.$sHeight1) / $this.$sStrength0)) + $p))
                        $cliff = 1;
                    if ($c > $this.$cCliff)
                        $cliff = 2;
                    if (Math.fround(var$24) > Math.fround(110.0 + Math.fround($p * 4.0)) && $c < Math.fround(Math.fround($this.$iCliff + Math.fround(Math.fround(Math.fround(var$24) - $this.$iHeight) / $this.$iStrength)) + $p))
                        $cliff = 3;
                    if ($cliff == 1)
                        $base[$i] = aw_JavaRandom_nextInt($rand, 3) ? nmi_Blocks_stone : nmi_Blocks_cobblestone;
                    else if ($cliff == 2) {
                        $noise = $metadata.data;
                        $base[$i] = nmi_Blocks_stained_hardened_clay;
                        $noise[$i] = 9;
                    } else if ($cliff == 3)
                        $base[$i] = nmi_Blocks_snow;
                    else if ($y >= 0)
                        $base[$i] = nmi_Blocks_grass;
                    else if ($this.$beach2) {
                        $base[$i] = $this.$beachBlock3;
                        $gravel = 1;
                    } else if ($k >= 62)
                        $base[$i] = $this.$topBlock0;
                    else
                        $base[$i] = $this.$fillerBlock0;
                } else if ($depth < 6) {
                    if ($cliff == 1)
                        $base[$i] = $world;
                    else if ($cliff == 2) {
                        $noise = $metadata.data;
                        $base[$i] = nmi_Blocks_stained_hardened_clay;
                        $noise[$i] = 9;
                    } else if ($cliff == 3)
                        $base[$i] = nmi_Blocks_snow;
                    else if (!$gravel)
                        $base[$i] = nmi_Blocks_dirt;
                    else
                        $base[$i] = nmi_Blocks_gravel;
                }
            }
        }
        $k = $k + (-1) | 0;
    }
};
function rt_TerrainHilly() {
    let a = this; rt_TerrainBase.call(a);
    a.$width4 = 0.0;
    a.$strength0 = 0.0;
    a.$lakeDepth = 0.0;
    a.$lakeWidth = 0.0;
    a.$terrainHeight = 0.0;
}
let rt_TerrainHilly__init_2 = ($this, $mountainWidth, $mountainStrength, $depthLake) => {
    rt_TerrainHilly__init_1($this, $mountainWidth, $mountainStrength, $depthLake, 260.0, 68.0);
},
rt_TerrainHilly__init_ = (var_0, var_1, var_2) => {
    let var_3 = new rt_TerrainHilly();
    rt_TerrainHilly__init_2(var_3, var_0, var_1, var_2);
    return var_3;
},
rt_TerrainHilly__init_1 = ($this, $mountainWidth, $mountainStrength, $depthLake, $widthLake, $height) => {
    $this.$width4 = $mountainWidth;
    $this.$strength0 = $mountainStrength;
    $this.$lakeDepth = $depthLake;
    $this.$lakeWidth = $widthLake;
    $this.$terrainHeight = $height;
},
rt_TerrainHilly__init_0 = (var_0, var_1, var_2, var_3, var_4) => {
    let var_5 = new rt_TerrainHilly();
    rt_TerrainHilly__init_1(var_5, var_0, var_1, var_2, var_3, var_4);
    return var_5;
},
rt_TerrainHilly_generateNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    let $h, $l, var$10, var$11, $m, $st, $c, $sm;
    $border = $x;
    $h = Math.fround(Math.fround($border) / 20.0);
    $l = $y;
    $ocean = Math.fround(Math.fround($l) / 20.0);
    var$10 = $perlin;
    var$11 = Math.fround(Math.fround(ru_PerlinNoise_noise2(var$10, $h, $ocean) * 2.0) + Math.fround(ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround($border) / 7.0), Math.fround(Math.fround($l) / 7.0)) * 0.800000011920929));
    $m = Math.fround(Math.fround(ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround($border) / $this.$width4), Math.fround(Math.fround($l) / $this.$width4)) * $this.$strength0) * $river);
    $h = Math.fround($m * Math.fround($m / 35.0));
    if ($h > 70.0)
        $h = Math.fround(70.0 + Math.fround(Math.fround($h - 70.0) / 2.5));
    $st = Math.fround($h * 0.699999988079071);
    if ($st > 20.0)
        $st = 20.0;
    $c = Math.fround(ru_CellNoise_noise($cell, Math.fround(Math.fround($border) / 30.0), Math.fround(Math.fround($l) / 30.0), 1.0) * Math.fround(5.0 + $st));
    $sm = Math.fround(Math.fround(ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround($border) / 30.0), Math.fround(Math.fround($l) / 30.0)) * 8.0) + ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround($border) / 8.0), Math.fround(Math.fround($l) / 8.0)));
    $ocean = $h + 10.0;
    $ocean = Math.fround(Math.fround($ocean) / 20.0) > 2.5 ? 2.5 : Math.fround(Math.fround($ocean) / 20.0);
    $river = Math.fround(Math.fround($h + Math.fround($sm * $ocean)) + $c);
    $l = Math.fround(ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround($border) / $this.$lakeWidth), Math.fround(Math.fround($l) / $this.$lakeWidth)) * $this.$lakeDepth);
    $border = Math.fround($l * Math.fround($l / 25.0));
    if ($border < (-8.0))
        $border = (-8.0);
    return Math.fround(Math.fround(Math.fround($this.$terrainHeight + var$11) + $river) - $border);
};
function rs_SurfaceMountainStoneMix1() {
    let a = this; rs_SurfaceBase.call(a);
    a.$beach = 0;
    a.$beachBlock = null;
    a.$min4 = 0.0;
    a.$sCliff2 = 0.0;
    a.$sHeight0 = 0.0;
    a.$sStrength2 = 0.0;
    a.$cCliff0 = 0.0;
    a.$mix = null;
    a.$mixHeight = 0.0;
    a.$topByte = 0;
}
let rs_SurfaceMountainStoneMix1__init_ = ($this, $top, $fill, $genBeach, $genBeachBlock, $minCliff, $stoneCliff, $stoneHeight, $stoneStrength, $clayCliff, $mixBlock, $mixSize) => {
    rs_SurfaceBase__init_($this, $top, $fill);
    $this.$sCliff2 = 1.5;
    $this.$sHeight0 = 60.0;
    $this.$sStrength2 = 65.0;
    $this.$cCliff0 = 1.5;
    $this.$topByte = 0;
    $this.$beach = $genBeach;
    $this.$beachBlock = $genBeachBlock;
    $this.$min4 = $minCliff;
    $this.$sCliff2 = $stoneCliff;
    $this.$sHeight0 = $stoneHeight;
    $this.$sStrength2 = $stoneStrength;
    $this.$cCliff0 = $clayCliff;
    $this.$mix = $mixBlock;
    $this.$mixHeight = $mixSize;
},
rs_SurfaceMountainStoneMix1__init_0 = (var_0, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10) => {
    let var_11 = new rs_SurfaceMountainStoneMix1();
    rs_SurfaceMountainStoneMix1__init_(var_11, var_0, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10);
    return var_11;
},
rs_SurfaceMountainStoneMix1_paintTerrain = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    let $c, $cliff, $gravel, $m, $k, var$20, var$21, $b, var$23, $p, var$25;
    $c = ru_CliffCalculator_calc($x, $y, $noise);
    $cliff = 0;
    $gravel = 0;
    $m = 0;
    $k = 255;
    $x = (($y * 16 | 0) + $x | 0) * 256 | 0;
    var$20 = $i;
    var$21 = $j;
    while ($k > (-1)) {
        $base = $blocks.data;
        $j = $x + $k | 0;
        $b = $base[$j];
        nmi_Blocks_$callClinit();
        if ($b === nmi_Blocks_air)
            $depth = (-1);
        else {
            $world = nmi_Blocks_stone;
            if ($b === $world) {
                $depth = $depth + 1 | 0;
                if (!$depth) {
                    $y = $rt_compare($k, 63);
                    if ($y < 0 && $this.$beach)
                        $gravel = 1;
                    var$23 = Math.fround(Math.fround(var$20) / 8.0);
                    $p = Math.fround(Math.fround(var$21) / 8.0);
                    var$25 = $k;
                    $river = Math.fround(Math.fround(var$25) / 8.0);
                    $cell = $perlin;
                    $p = Math.fround(ru_PerlinNoise_noise3($cell, var$23, $p, $river) * 0.5);
                    if ($c > $this.$min4 && $c > Math.fround(Math.fround($this.$sCliff2 - Math.fround(Math.fround(Math.fround(var$25) - $this.$sHeight0) / $this.$sStrength2)) + $p))
                        $cliff = 1;
                    if ($c > $this.$cCliff0)
                        $cliff = 2;
                    if ($cliff == 1)
                        $base[$j] = aw_JavaRandom_nextInt($rand, 3) ? nmi_Blocks_stone : nmi_Blocks_cobblestone;
                    else if ($cliff == 2) {
                        $noise = $metadata.data;
                        $base[$j] = nmi_Blocks_stained_hardened_clay;
                        $noise[$j] = 9;
                    } else if ($y < 0) {
                        if ($this.$beach) {
                            $base[$j] = $this.$beachBlock;
                            $gravel = 1;
                        } else if ($k < 62)
                            $base[$j] = $this.$fillerBlock0;
                        else {
                            $noise = $metadata.data;
                            $base[$j] = $this.$topBlock0;
                            $noise[$j] = $this.$topByte;
                        }
                    } else if (ru_PerlinNoise_noise2($cell, Math.fround(Math.fround(var$20) / 12.0), Math.fround(Math.fround(var$21) / 12.0)) > $this.$mixHeight) {
                        $base[$j] = $this.$mix;
                        $m = 1;
                    } else {
                        $noise = $metadata.data;
                        $base[$j] = $this.$topBlock0;
                        $noise[$j] = $this.$topByte;
                    }
                } else if ($depth < 6) {
                    if ($cliff == 1)
                        $base[$j] = $world;
                    else if ($cliff == 2) {
                        $noise = $metadata.data;
                        $base[$j] = nmi_Blocks_stained_hardened_clay;
                        $noise[$j] = 9;
                    } else if ($gravel)
                        $base[$j] = $this.$beachBlock;
                    else if (!$m)
                        $base[$j] = $this.$fillerBlock0;
                    else
                        $base[$j] = $this.$mix;
                }
            }
        }
        $k = $k + (-1) | 0;
    }
},
rt_TerrainPolar = $rt_classWithoutFields(rt_TerrainBase),
rs_SurfacePolar = $rt_classWithoutFields(rs_SurfaceBase),
rs_SurfacePolar_paintTerrain = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    let $water, $riverPaint, $grass, var$18, var$19, var$20, var$21, $k, $b;
    $water = 0;
    $riverPaint = 0;
    $grass = 0;
    if ($river > 0.05000000074505806) {
        var$18 = $i;
        var$19 = Math.fround(Math.fround(var$18) / 10.0);
        var$20 = $j;
        var$21 = Math.fround(Math.fround(var$20) / 10.0);
        $world = $perlin;
        if (Math.fround($river + Math.fround(ru_PerlinNoise_noise2($world, var$19, var$21) * 0.10000000149011612)) > 0.8600000143051147) {
            $riverPaint = 1;
            if (ru_PerlinNoise_noise2($world, Math.fround(Math.fround(var$18) / 12.0), Math.fround(Math.fround(var$20) / 12.0)) > 0.25)
                $grass = 1;
        }
    }
    $k = 255;
    $j = (($y * 16 | 0) + $x | 0) * 256 | 0;
    while ($k > (-1)) {
        $base = $blocks.data;
        $i = $j + $k | 0;
        $b = $base[$i];
        nmi_Blocks_$callClinit();
        if ($b === nmi_Blocks_air)
            $depth = (-1);
        else if ($b === nmi_Blocks_stone) {
            $depth = $depth + 1 | 0;
            if (!$riverPaint) {
                if ($depth > (-1) && $depth < 9) {
                    $base[$i] = nmi_Blocks_snow;
                    if (!$depth && $k > 61 && $k < 254)
                        ru_SnowheightCalculator_calc($x, $y, $k, $blocks, $metadata, $noise);
                }
            } else if ($grass && $depth < 4)
                $base[$i] = nmi_Blocks_dirt;
            else if (!$depth)
                $base[$i] = aw_JavaRandom_nextInt($rand, 2) ? nmi_Blocks_cobblestone : nmi_Blocks_stone;
        } else if (!$water && $b === nmi_Blocks_water) {
            $base[$i] = nmi_Blocks_ice;
            $water = 1;
        }
        $k = $k + (-1) | 0;
    }
},
rt_TerrainMountainSpikes = $rt_classWithoutFields(rt_TerrainBase),
rt_TerrainMountainSpikes__init_0 = $this => {
    return;
},
rt_TerrainMountainSpikes__init_ = () => {
    let var_0 = new rt_TerrainMountainSpikes();
    rt_TerrainMountainSpikes__init_0(var_0);
    return var_0;
},
rt_TerrainMountainSpikes_generateNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    let var$8, $b, var$10, var$11, var$12, var$13, var$14, $h, $d, $d2;
    var$8 = $x;
    $b = Math.fround(Math.fround(var$8) / 300.0);
    var$10 = $y;
    $border = Math.fround(Math.fround(var$10) / 300.0);
    var$11 = $perlin;
    $b = Math.fround(12.0 + Math.fround(ru_PerlinNoise_noise2(var$11, $b, $border) * 6.0));
    var$12 = $x;
    var$13 = var$12 / 200.0;
    var$14 = $y;
    $h = Math.fround(Math.fround(ru_CellNoise_noise($cell, var$13, var$14 / 200.0, 1.0) * $b) * $river);
    $river = Math.fround($h * Math.fround($h * 1.5));
    if ($river > 155.0)
        $river = 155.0;
    if ($river > 2.0) {
        $border = $river - 2.0;
        $d = Math.fround(Math.fround($border) / 2.0) > 8.0 ? 8.0 : Math.fround(Math.fround($border) / 2.0);
        $river = Math.fround(Math.fround($river + Math.fround(ru_PerlinNoise_noise2(var$11, Math.fround(Math.fround(var$8) / 30.0), Math.fround(Math.fround(var$10) / 30.0)) * $d)) + Math.fround(Math.fround(ru_PerlinNoise_noise2(var$11, Math.fround(Math.fround(var$8) / 50.0), Math.fround(Math.fround(var$10) / 50.0)) * $d) * 0.5));
        if ($river > 35.0) {
            $border = $river - 35.0;
            $d2 = Math.fround(Math.fround($border) / 1.5) > 30.0 ? 30.0 : Math.fround(Math.fround($border) / 1.5);
            $river = Math.fround($river + Math.fround(ru_CellNoise_noise($cell, var$12 / 25.0, var$14 / 25.0, 1.0) * $d2));
        }
    }
    return Math.fround(Math.fround(45.0 + Math.fround(Math.fround($river + Math.fround(ru_PerlinNoise_noise2(var$11, Math.fround(Math.fround(var$8) / 18.0), Math.fround(Math.fround(var$10) / 18.0)) * 3.0)) + Math.fround(ru_PerlinNoise_noise2(var$11, Math.fround(Math.fround(var$8) / 8.0), Math.fround(Math.fround(var$10) / 8.0)) * 2.0))) + Math.fround($b * 2.0));
},
rt_TerrainMountainRiver = $rt_classWithoutFields(rt_TerrainBase),
rt_TerrainMountainRiver__init_0 = $this => {
    return;
},
rt_TerrainMountainRiver__init_ = () => {
    let var_0 = new rt_TerrainMountainRiver();
    rt_TerrainMountainRiver__init_0(var_0);
    return var_0;
},
rt_TerrainMountainRiver_generateNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    let $d, var$9, var$10, $h, $d2;
    $border = $x;
    $d = Math.fround(Math.fround($border) / 300.0);
    var$9 = $y;
    $ocean = Math.fround(Math.fround(var$9) / 300.0);
    var$10 = $perlin;
    $h = Math.fround(Math.fround(ru_PerlinNoise_noise2(var$10, $d, $ocean) * 135.0) * $river);
    $h = Math.fround($h * Math.fround($h / 32.0));
    if ($h > 150.0)
        $h = 150.0;
    if ($h < 10.0)
        $h = Math.fround($h + Math.fround(Math.fround(ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround($border) / 14.0), Math.fround(Math.fround(var$9) / 14.0)) * Math.fround(10.0 - $h)) * 0.20000000298023224));
    if ($h > 10.0) {
        $ocean = $h - 10.0;
        $d = Math.fround(Math.fround($ocean) / 2.0) > 8.0 ? 8.0 : Math.fround(Math.fround($ocean) / 2.0);
        $h = Math.fround(Math.fround($h + Math.fround(ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround($border) / 35.0), Math.fround(Math.fround(var$9) / 35.0)) * $d)) + Math.fround(Math.fround(ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround($border) / 60.0), Math.fround(Math.fround(var$9) / 60.0)) * $d) * 0.5));
        if ($h > 35.0) {
            $ocean = $h - 35.0;
            $d2 = Math.fround(Math.fround($ocean) / 1.5) > 30.0 ? 30.0 : Math.fround(Math.fround($ocean) / 1.5);
            $h = Math.fround($h + Math.fround(ru_CellNoise_noise($cell, $x / 25.0, $y / 25.0, 1.0) * $d2));
        }
    }
    if ($h > 2.0) {
        $ocean = $h - 2.0;
        $d = Math.fround(Math.fround($ocean) / 2.0) > 4.0 ? 4.0 : Math.fround(Math.fround($ocean) / 2.0);
        $d2 = Math.fround($h + Math.fround(ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround($border) / 28.0), Math.fround(Math.fround(var$9) / 28.0)) * $d));
        $ocean = ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround($border) / 18.0), Math.fround(Math.fround(var$9) / 18.0));
        $river = $d / 2.0;
        $h = Math.fround(Math.fround($d2 + Math.fround($ocean * Math.fround($river))) + Math.fround(ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround($border) / 8.0), Math.fround(Math.fround(var$9) / 8.0)) * Math.fround($river)));
    }
    return Math.fround($h + 67.0);
},
rt_TerrainFlatLakes = $rt_classWithoutFields(rt_TerrainBase),
rt_TerrainFlatLakes_generateNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    let $h, var$9;
    $border = $x;
    $h = Math.fround(Math.fround($border) / 300.0);
    var$9 = $y;
    $ocean = Math.fround(Math.fround(var$9) / 300.0);
    $cell = $perlin;
    $h = Math.fround(Math.fround(ru_PerlinNoise_noise2($cell, $h, $ocean) * 40.0) * $river);
    if ($h > 3.0)
        $h = 3.0;
    $ocean = Math.fround($h + Math.fround(Math.fround(ru_PerlinNoise_noise2($cell, Math.fround(Math.fround($border) / 50.0), Math.fround(Math.fround(var$9) / 50.0)) * Math.fround(12.0 - $h)) * 0.4000000059604645));
    return Math.fround(62.0 + Math.fround($ocean + Math.fround(Math.fround(ru_PerlinNoise_noise2($cell, Math.fround(Math.fround($border) / 15.0), Math.fround(Math.fround(var$9) / 15.0)) * Math.fround(12.0 - $ocean)) * 0.15000000596046448)));
},
rt_TerrainMountain = $rt_classWithoutFields(rt_TerrainBase),
rt_TerrainMountain_generateNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    let $d, var$9, $h, $d2;
    $border = $x;
    $d = Math.fround(Math.fround($border) / 300.0);
    var$9 = $y;
    $ocean = Math.fround(Math.fround(var$9) / 300.0);
    $perlin = $perlin;
    $h = Math.fround(Math.fround(ru_PerlinNoise_noise2($perlin, $d, $ocean) * 135.0) * $river);
    $river = Math.fround($h * Math.fround($h / 32.0));
    if ($river > 150.0)
        $river = 150.0;
    if ($river > 10.0) {
        $ocean = $river - 10.0;
        $d = Math.fround(Math.fround($ocean) / 2.0) > 8.0 ? 8.0 : Math.fround(Math.fround($ocean) / 2.0);
        $river = Math.fround(Math.fround($river + Math.fround(ru_PerlinNoise_noise2($perlin, Math.fround(Math.fround($border) / 35.0), Math.fround(Math.fround(var$9) / 35.0)) * $d)) + Math.fround(Math.fround(ru_PerlinNoise_noise2($perlin, Math.fround(Math.fround($border) / 60.0), Math.fround(Math.fround(var$9) / 60.0)) * $d) * 0.5));
        if ($river > 35.0) {
            $ocean = $river - 35.0;
            $d2 = Math.fround(Math.fround($ocean) / 1.5) > 30.0 ? 30.0 : Math.fround(Math.fround($ocean) / 1.5);
            $river = Math.fround($river + Math.fround(ru_CellNoise_noise($cell, $x / 25.0, $y / 25.0, 1.0) * $d2));
        }
    }
    return Math.fround(Math.fround(Math.fround(Math.fround($river + Math.fround(ru_PerlinNoise_noise2($perlin, Math.fround(Math.fround($border) / 28.0), Math.fround(Math.fround(var$9) / 28.0)) * 4.0)) + Math.fround(ru_PerlinNoise_noise2($perlin, Math.fround(Math.fround($border) / 18.0), Math.fround(Math.fround(var$9) / 18.0)) * 2.0)) + Math.fround(ru_PerlinNoise_noise2($perlin, Math.fround(Math.fround($border) / 8.0), Math.fround(Math.fround(var$9) / 8.0)) * 2.0)) + 67.0);
},
rs_SurfaceTundra = $rt_classWithoutFields(rs_SurfaceBase),
rs_SurfaceTundra_paintTerrain = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    let var$15, var$16, var$17, $p, $c, $cliff, $gravel, $k, var$23, var$24, var$25, var$26, $b, var$28;
    var$15 = $i;
    $river = Math.fround(Math.fround(var$15) / 8.0);
    var$16 = $j;
    var$17 = Math.fround(Math.fround(var$16) / 8.0);
    $perlin = $perlin;
    $p = Math.fround(ru_PerlinNoise_noise2($perlin, $river, var$17) * 0.5);
    $c = ru_CliffCalculator_calc($x, $y, $noise);
    $cliff = 0;
    $gravel = 0;
    $k = 255;
    var$23 = (($y * 16 | 0) + $x | 0) * 256 | 0;
    $x = $rt_compare_less($c, 0.44999998807907104);
    $y = $rt_compare_less($c, 1.5);
    var$24 = $p * 4.0;
    var$25 = $p * 0.6000000238418579;
    while ($k > (-1)) {
        a: {
            $base = $blocks.data;
            var$26 = var$23 + $k | 0;
            $b = $base[var$26];
            nmi_Blocks_$callClinit();
            if ($b === nmi_Blocks_air) {
                $depth = (-1);
                break a;
            }
            $world = nmi_Blocks_stone;
            if ($b !== $world)
                break a;
            $depth = $depth + 1 | 0;
            if ($depth) {
                if ($depth >= 6)
                    break a;
                if ($cliff == 1) {
                    $base[var$26] = $world;
                    break a;
                }
                if ($cliff == 2) {
                    $noise = $metadata.data;
                    $base[var$26] = nmi_Blocks_stained_hardened_clay;
                    $noise[var$26] = 9;
                    break a;
                }
                if ($cliff == 3) {
                    $base[var$26] = nmi_Blocks_snow;
                    break a;
                }
                if (!$gravel) {
                    $base[var$26] = nmi_Blocks_dirt;
                    break a;
                }
                $base[var$26] = nmi_Blocks_gravel;
                break a;
            }
            $j = $rt_compare($k, 63);
            if ($j < 0)
                $gravel = 1;
            if ($x > 0 && $c > Math.fround(Math.fround(1.5 - Math.fround(Math.fround(Math.fround($k) - 60.0) / 65.0)) + $p))
                $cliff = 1;
            if ($y > 0)
                $cliff = 2;
            var$28 = $k;
            if (Math.fround(var$28) > Math.fround(110.0 + Math.fround(var$24)) && $c < Math.fround(Math.fround(0.30000001192092896 + Math.fround(Math.fround(Math.fround(var$28) - 100.0) / 50.0)) + $p))
                $cliff = 3;
            if ($cliff == 1) {
                $base[var$26] = aw_JavaRandom_nextInt($rand, 3) ? nmi_Blocks_stone : nmi_Blocks_cobblestone;
                break a;
            }
            if ($cliff == 2) {
                $noise = $metadata.data;
                $base[var$26] = nmi_Blocks_stained_hardened_clay;
                $noise[var$26] = 9;
                break a;
            }
            if ($cliff == 3) {
                $base[var$26] = nmi_Blocks_snow;
                break a;
            }
            if (Math.fround(ru_PerlinNoise_noise2($perlin, Math.fround(Math.fround(var$15) / 50.0), Math.fround(Math.fround(var$16) / 50.0)) + Math.fround(var$25)) > 0.23999999463558197) {
                $noise = $metadata.data;
                $base[var$26] = nmi_Blocks_dirt;
                $noise[var$26] = 2;
                break a;
            }
            if ($j >= 0) {
                $base[var$26] = nmi_Blocks_grass;
                break a;
            }
            $base[var$26] = nmi_Blocks_gravel;
            $gravel = 1;
        }
        $k = $k + (-1) | 0;
    }
};
function rs_SurfaceMountainStone() {
    let a = this; rs_SurfaceBase.call(a);
    a.$beach1 = 0;
    a.$beachBlock0 = null;
    a.$min3 = 0.0;
    a.$sCliff = 0.0;
    a.$sHeight2 = 0.0;
    a.$sStrength = 0.0;
    a.$cCliff2 = 0.0;
    a.$topByte0 = 0;
}
let rs_SurfaceMountainStone__init_ = ($this, $top, $fill, $genBeach, $genBeachBlock, $minCliff) => {
    rs_SurfaceBase__init_($this, $top, $fill);
    $this.$sCliff = 1.5;
    $this.$sHeight2 = 60.0;
    $this.$sStrength = 65.0;
    $this.$cCliff2 = 1.5;
    $this.$topByte0 = 0;
    $this.$beach1 = $genBeach;
    $this.$beachBlock0 = $genBeachBlock;
    $this.$min3 = $minCliff;
},
rs_SurfaceMountainStone__init_1 = (var_0, var_1, var_2, var_3, var_4) => {
    let var_5 = new rs_SurfaceMountainStone();
    rs_SurfaceMountainStone__init_(var_5, var_0, var_1, var_2, var_3, var_4);
    return var_5;
},
rs_SurfaceMountainStone__init_0 = ($this, $top, $fill, $genBeach, $genBeachBlock, $minCliff, $stoneCliff, $stoneHeight, $stoneStrength, $clayCliff) => {
    rs_SurfaceMountainStone__init_($this, $top, $fill, $genBeach, $genBeachBlock, $minCliff);
    $this.$sCliff = $stoneCliff;
    $this.$sHeight2 = $stoneHeight;
    $this.$sStrength = $stoneStrength;
    $this.$cCliff2 = $clayCliff;
},
rs_SurfaceMountainStone__init_2 = (var_0, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8) => {
    let var_9 = new rs_SurfaceMountainStone();
    rs_SurfaceMountainStone__init_0(var_9, var_0, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8);
    return var_9;
},
rs_SurfaceMountainStone_paintTerrain = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    let $c, $cliff, $gravel, $k, var$19, var$20, $b, var$22, $p, var$24;
    $c = ru_CliffCalculator_calc($x, $y, $noise);
    $cliff = 0;
    $gravel = 0;
    $k = 255;
    $x = (($y * 16 | 0) + $x | 0) * 256 | 0;
    var$19 = $i;
    var$20 = $j;
    while ($k > (-1)) {
        $base = $blocks.data;
        $i = $x + $k | 0;
        $b = $base[$i];
        nmi_Blocks_$callClinit();
        if ($b === nmi_Blocks_air)
            $depth = (-1);
        else {
            $world = nmi_Blocks_stone;
            if ($b === $world) {
                $depth = $depth + 1 | 0;
                if (!$depth) {
                    $y = $rt_compare($k, 63);
                    if ($y < 0 && $this.$beach1)
                        $gravel = 1;
                    var$22 = Math.fround(Math.fround(var$19) / 8.0);
                    $p = Math.fround(Math.fround(var$20) / 8.0);
                    var$24 = $k;
                    $river = Math.fround(Math.fround(var$24) / 8.0);
                    $p = Math.fround(ru_PerlinNoise_noise3($perlin, var$22, $p, $river) * 0.5);
                    if ($c > $this.$min3 && $c > Math.fround(Math.fround($this.$sCliff - Math.fround(Math.fround(Math.fround(var$24) - $this.$sHeight2) / $this.$sStrength)) + $p))
                        $cliff = 1;
                    if ($c > $this.$cCliff2)
                        $cliff = 2;
                    if ($cliff == 1)
                        $base[$i] = aw_JavaRandom_nextInt($rand, 3) ? nmi_Blocks_stone : nmi_Blocks_cobblestone;
                    else if ($cliff == 2) {
                        $noise = $metadata.data;
                        $base[$i] = nmi_Blocks_stained_hardened_clay;
                        $noise[$i] = 9;
                    } else if ($y >= 0) {
                        $noise = $metadata.data;
                        $base[$i] = $this.$topBlock0;
                        $noise[$i] = $this.$topByte0;
                    } else if ($this.$beach1) {
                        $base[$i] = $this.$beachBlock0;
                        $gravel = 1;
                    } else if ($k < 62)
                        $base[$i] = $this.$fillerBlock0;
                    else {
                        $noise = $metadata.data;
                        $base[$i] = $this.$topBlock0;
                        $noise[$i] = $this.$topByte0;
                    }
                } else if ($depth < 6) {
                    if ($cliff == 1)
                        $base[$i] = $world;
                    else if ($cliff == 2) {
                        $noise = $metadata.data;
                        $base[$i] = nmi_Blocks_stained_hardened_clay;
                        $noise[$i] = 9;
                    } else if (!$gravel)
                        $base[$i] = $this.$fillerBlock0;
                    else
                        $base[$i] = $this.$beachBlock0;
                }
            }
        }
        $k = $k + (-1) | 0;
    }
},
rt_TerrainGrasslandFlats = $rt_classWithoutFields(rt_TerrainBase),
rt_TerrainGrasslandFlats_generateNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    let $h, $l, var$10, $m, $sm;
    $border = $x;
    $h = Math.fround(Math.fround($border) / 100.0);
    $l = $y;
    $ocean = Math.fround(Math.fround($l) / 100.0);
    $perlin = $perlin;
    var$10 = Math.fround(Math.fround(ru_PerlinNoise_noise2($perlin, $h, $ocean) * 7.0) + Math.fround(ru_PerlinNoise_noise2($perlin, Math.fround(Math.fround($border) / 20.0), Math.fround(Math.fround($l) / 20.0)) * 2.0));
    $m = Math.fround(Math.fround(ru_PerlinNoise_noise2($perlin, Math.fround(Math.fround($border) / 180.0), Math.fround(Math.fround($l) / 180.0)) * 70.0) * $river);
    $m = Math.fround($m * Math.fround($m / 40.0));
    $sm = Math.fround(ru_PerlinNoise_noise2($perlin, Math.fround(Math.fround($border) / 30.0), Math.fround(Math.fround($l) / 30.0)) * 8.0);
    $river = $m / 20.0;
    $ocean = Math.fround($river) > 3.75 ? 3.75 : Math.fround($river);
    $river = Math.fround($m + Math.fround($sm * $ocean));
    $l = Math.fround(ru_PerlinNoise_noise2($perlin, Math.fround(Math.fround($border) / 260.0), Math.fround(Math.fround($l) / 260.0)) * 38.0);
    $border = Math.fround($l * Math.fround($l / 25.0));
    if ($border < (-8.0))
        $border = (-8.0);
    return Math.fround(Math.fround(Math.fround(68.0 + var$10) + $river) - $border);
};
function rt_TerrainDuneValley() {
    rt_TerrainBase.call(this);
    this.$valley = 0.0;
}
let rt_TerrainDuneValley__init_0 = ($this, $valleySize) => {
    $this.$valley = $valleySize;
},
rt_TerrainDuneValley__init_ = var_0 => {
    let var_1 = new rt_TerrainDuneValley();
    rt_TerrainDuneValley__init_0(var_1, var_0);
    return var_1;
},
rt_TerrainDuneValley_generateNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    let var$8, $r, var$10, $h;
    $ocean = $x;
    $border = Math.fround(Math.fround($ocean) / $this.$valley);
    var$8 = $y;
    $r = Math.fround(Math.fround(var$8) / $this.$valley);
    var$10 = $perlin;
    $h = Math.fround(Math.fround(Math.fround(ru_PerlinNoise_noise2(var$10, $border, $r) + 0.25) * 65.0) * $river);
    if ($h < 1.0)
        $h = 1.0;
    return Math.fround(70.0 + Math.fround(Math.fround(Math.fround($h + Math.fround(Math.fround(ru_CellNoise_noise($cell, $x / 50.0, $y / 50.0, 1.0) * $h) * 2.0)) + Math.fround(ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround($ocean) / 40.0), Math.fround(Math.fround(var$8) / 40.0)) * 8.0)) + Math.fround(ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround($ocean) / 14.0), Math.fround(Math.fround(var$8) / 14.0)) * 2.0)));
};
function rs_SurfaceDuneValley() {
    let a = this; rs_SurfaceBase.call(a);
    a.$valley0 = 0.0;
    a.$dirt = 0;
    a.$mix0 = 0;
}
let rs_SurfaceDuneValley__init_ = ($this, $top, $fill, $valleySize, $d, $m) => {
    rs_SurfaceBase__init_($this, $top, $fill);
    $this.$valley0 = $valleySize;
    $this.$dirt = $d;
    $this.$mix0 = $m;
},
rs_SurfaceDuneValley__init_0 = (var_0, var_1, var_2, var_3, var_4) => {
    let var_5 = new rs_SurfaceDuneValley();
    rs_SurfaceDuneValley__init_(var_5, var_0, var_1, var_2, var_3, var_4);
    return var_5;
},
rs_SurfaceDuneValley_paintTerrain = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    let var$15, var$16, $m, $h, $sand, $k, var$21, var$22, var$23, $b;
    var$15 = $i;
    $river = Math.fround(Math.fround(var$15) / $this.$valley0);
    var$16 = $j;
    $m = Math.fround(Math.fround(var$16) / $this.$valley0);
    $rand = $perlin;
    $h = Math.fround(Math.fround(ru_PerlinNoise_noise2($rand, $river, $m) + 0.25) * 65.0);
    if ($h < 1.0)
        $h = 1.0;
    $m = ru_PerlinNoise_noise2($rand, Math.fround(Math.fround(var$15) / 12.0), Math.fround(Math.fround(var$16) / 12.0));
    $sand = 0;
    $k = 255;
    var$21 = (($y * 16 | 0) + $x | 0) * 256 | 0;
    var$22 = $rt_compare($m, (-0.2800000011920929));
    $j = $rt_compare($m, 0.2199999988079071);
    $y = ($x * 16 | 0) + $y | 0;
    while ($k > (-1)) {
        a: {
            var$23 = $blocks.data;
            $x = var$21 + $k | 0;
            $b = var$23[$x];
            nmi_Blocks_$callClinit();
            if ($b === nmi_Blocks_air)
                $depth = (-1);
            else if ($b === nmi_Blocks_stone) {
                $depth = $depth + 1 | 0;
                if (!$depth) {
                    b: {
                        if (!(Math.fround($k) > Math.fround(Math.fround(90.0 + Math.fround(ru_PerlinNoise_noise2($rand, Math.fround(Math.fround(var$15) / 24.0), Math.fround(Math.fround(var$16) / 24.0)) * 10.0)) - $h))) {
                            if (var$22 >= 0)
                                break b;
                            if (!$this.$mix0)
                                break b;
                        }
                        $noise = $base.data;
                        var$23[$x] = nmi_Blocks_sand;
                        $noise[$y] = ra_RWGBiomes_baseHotDesert;
                        $sand = 1;
                        break a;
                    }
                    if (!($this.$dirt && $j < 0) && $k >= 62)
                        var$23[$x] = $this.$topBlock0;
                    else {
                        $noise = $metadata.data;
                        var$23[$x] = nmi_Blocks_dirt;
                        $noise[$x] = 1;
                    }
                } else if ($depth < 6) {
                    if (!$sand)
                        var$23[$x] = $this.$fillerBlock0;
                    else if ($depth >= 4)
                        var$23[$x] = nmi_Blocks_sandstone;
                    else
                        var$23[$x] = nmi_Blocks_sand;
                }
            }
        }
        $k = $k + (-1) | 0;
    }
};
function rs_SurfaceGrasslandMix1() {
    let a = this; rs_SurfaceBase.call(a);
    a.$mixBlock = null;
    a.$cliffBlock11 = null;
    a.$cliffBlock20 = null;
    a.$width2 = 0.0;
    a.$height4 = 0.0;
}
let rs_SurfaceGrasslandMix1__init_ = ($this, $top, $filler, $mix, $cliff1, $cliff2, $mixWidth, $mixHeight) => {
    rs_SurfaceBase__init_($this, $top, $filler);
    $this.$mixBlock = $mix;
    $this.$cliffBlock11 = $cliff1;
    $this.$cliffBlock20 = $cliff2;
    $this.$width2 = $mixWidth;
    $this.$height4 = $mixHeight;
},
rs_SurfaceGrasslandMix1__init_0 = (var_0, var_1, var_2, var_3, var_4, var_5, var_6) => {
    let var_7 = new rs_SurfaceGrasslandMix1();
    rs_SurfaceGrasslandMix1__init_(var_7, var_0, var_1, var_2, var_3, var_4, var_5, var_6);
    return var_7;
},
rs_SurfaceGrasslandMix1_paintTerrain = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    let $cliff, $k, var$17, var$18, $b, $c;
    $cliff = !(ru_CliffCalculator_calc($x, $y, $noise) > 1.399999976158142) ? 0 : 1;
    $k = 255;
    $x = (($y * 16 | 0) + $x | 0) * 256 | 0;
    var$17 = $i;
    var$18 = $j;
    while ($k > (-1)) {
        $metadata = $blocks.data;
        $j = $x + $k | 0;
        $b = $metadata[$j];
        nmi_Blocks_$callClinit();
        if ($b === nmi_Blocks_air)
            $depth = (-1);
        else if ($b === nmi_Blocks_stone) {
            $depth = $depth + 1 | 0;
            if ($cliff) {
                if ($depth > (-1) && $depth < 2)
                    $metadata[$j] = aw_JavaRandom_nextInt($rand, 3) ? $this.$cliffBlock11 : $this.$cliffBlock20;
                else if ($depth < 10)
                    $metadata[$j] = $this.$cliffBlock11;
            } else if (!$depth && $k > 61) {
                $river = Math.fround(Math.fround(var$17) / $this.$width2);
                $c = Math.fround(Math.fround(var$18) / $this.$width2);
                if (!(ru_PerlinNoise_noise2($perlin, $river, $c) > $this.$height4))
                    $metadata[$j] = $this.$topBlock0;
                else
                    $metadata[$j] = $this.$mixBlock;
            } else if ($depth < 4)
                $metadata[$j] = $this.$fillerBlock0;
        }
        $k = $k + (-1) | 0;
    }
},
rt_TerrainGrasslandMountains = $rt_classWithoutFields(rt_TerrainBase),
rt_TerrainGrasslandMountains_generateNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    let $h, $l, var$10, $m, var$12, $c, $sm;
    $border = $x;
    $h = Math.fround(Math.fround($border) / 100.0);
    $l = $y;
    $ocean = Math.fround(Math.fround($l) / 100.0);
    var$10 = $perlin;
    $ocean = Math.fround(Math.fround(ru_PerlinNoise_noise2(var$10, $h, $ocean) * 7.0) + Math.fround(ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround($border) / 20.0), Math.fround(Math.fround($l) / 20.0)) * 2.0));
    $m = Math.fround(Math.fround(ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround($border) / 230.0), Math.fround(Math.fround($l) / 230.0)) * 120.0) * $river);
    var$12 = Math.fround($m * Math.fround($m / 35.0));
    if (var$12 > 70.0)
        var$12 = Math.fround(70.0 + Math.fround(Math.fround(var$12 - 70.0) / 2.5));
    $c = Math.fround(ru_CellNoise_noise($cell, Math.fround(Math.fround($border) / 30.0), Math.fround(Math.fround($l) / 30.0), 1.0) * Math.fround(var$12 * 0.30000001192092896));
    $sm = Math.fround(Math.fround(ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround($border) / 30.0), Math.fround(Math.fround($l) / 30.0)) * 8.0) + ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround($border) / 8.0), Math.fround(Math.fround($l) / 8.0)));
    $river = var$12 / 20.0;
    $river = Math.fround($river) > 2.5 ? 2.5 : Math.fround($river);
    $river = Math.fround(Math.fround(var$12 + Math.fround($sm * $river)) + $c);
    $l = Math.fround(ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround($border) / 260.0), Math.fround(Math.fround($l) / 260.0)) * 38.0);
    $l = Math.fround($l * Math.fround($l / 25.0));
    if ($l < (-8.0))
        $l = (-8.0);
    return Math.fround(Math.fround(Math.fround(68.0 + $ocean) + $river) - $l);
},
rsr_SurfaceRiverOasis = $rt_classWithoutFields(rs_SurfaceBase),
rsr_SurfaceRiverOasis__init_0 = $this => {
    nmi_Blocks_$callClinit();
    rs_SurfaceBase__init_($this, nmi_Blocks_grass, nmi_Blocks_dirt);
},
rsr_SurfaceRiverOasis__init_ = () => {
    let var_0 = new rsr_SurfaceRiverOasis();
    rsr_SurfaceRiverOasis__init_0(var_0);
    return var_0;
},
rsr_SurfaceRiverOasis_paintTerrain = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    let var$15, var$16, $k, $b;
    a: {
        if ($river > 0.05000000074505806) {
            var$15 = Math.fround(Math.fround($i) / 10.0);
            var$16 = Math.fround(Math.fround($j) / 10.0);
            if (Math.fround($river + Math.fround(ru_PerlinNoise_noise2($perlin, var$15, var$16) * 0.15000000596046448)) > 0.800000011920929) {
                $k = 255;
                $i = (($y * 16 | 0) + $x | 0) * 256 | 0;
                while (true) {
                    if ($k <= (-1))
                        break a;
                    $metadata = $blocks.data;
                    $j = $i + $k | 0;
                    $b = $metadata[$j];
                    nmi_Blocks_$callClinit();
                    if ($b === nmi_Blocks_air)
                        $depth = (-1);
                    else if ($b !== nmi_Blocks_water) {
                        $depth = $depth + 1 | 0;
                        if (!$depth && $k > 61)
                            $metadata[$j] = nmi_Blocks_grass;
                        else {
                            $x = $rt_compare($depth, 4);
                            if ($x < 0)
                                $metadata[$j] = nmi_Blocks_dirt;
                            else if ($x > 0)
                                return;
                        }
                    }
                    $k = $k + (-1) | 0;
                }
            }
        }
    }
};
function rs_SurfaceGrasslandMixBig() {
    let a = this; rs_SurfaceBase.call(a);
    a.$mixBlockTop = null;
    a.$mixBlockFill = null;
    a.$cliffBlock12 = null;
    a.$cliffBlock21 = null;
    a.$width0 = 0.0;
    a.$height3 = 0.0;
    a.$smallW = 0.0;
    a.$smallS = 0.0;
}
let rs_SurfaceGrasslandMixBig__init_ = ($this, $top, $filler, $mixTop, $mixFill, $cliff1, $cliff2, $mixWidth, $mixHeight, $smallWidth, $smallStrength) => {
    rs_SurfaceBase__init_($this, $top, $filler);
    $this.$mixBlockTop = $mixTop;
    $this.$mixBlockFill = $mixFill;
    $this.$cliffBlock12 = $cliff1;
    $this.$cliffBlock21 = $cliff2;
    $this.$width0 = $mixWidth;
    $this.$height3 = $mixHeight;
    $this.$smallW = $smallWidth;
    $this.$smallS = $smallStrength;
},
rs_SurfaceGrasslandMixBig__init_0 = (var_0, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9) => {
    let var_10 = new rs_SurfaceGrasslandMixBig();
    rs_SurfaceGrasslandMixBig__init_(var_10, var_0, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9);
    return var_10;
},
rs_SurfaceGrasslandMixBig_paintTerrain = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    let $cliff, $mix, $k, var$18, var$19, $b, $c;
    $cliff = !(ru_CliffCalculator_calc($x, $y, $noise) > 1.399999976158142) ? 0 : 1;
    $mix = 0;
    $k = 255;
    $x = (($y * 16 | 0) + $x | 0) * 256 | 0;
    var$18 = $i;
    var$19 = $j;
    while ($k > (-1)) {
        $metadata = $blocks.data;
        $i = $x + $k | 0;
        $b = $metadata[$i];
        nmi_Blocks_$callClinit();
        if ($b === nmi_Blocks_air)
            $depth = (-1);
        else if ($b === nmi_Blocks_stone) {
            $depth = $depth + 1 | 0;
            if ($cliff) {
                if ($depth > (-1) && $depth < 2)
                    $metadata[$i] = aw_JavaRandom_nextInt($rand, 3) ? $this.$cliffBlock12 : $this.$cliffBlock21;
                else if ($depth < 10)
                    $metadata[$i] = $this.$cliffBlock12;
            } else if (!$depth && $k > 61) {
                $river = Math.fround(Math.fround(var$18) / $this.$width0);
                $c = Math.fround(Math.fround(var$19) / $this.$width0);
                $cell = $perlin;
                if (!(Math.fround(ru_PerlinNoise_noise2($cell, $river, $c) + Math.fround(ru_PerlinNoise_noise2($cell, Math.fround(Math.fround(var$18) / $this.$smallW), Math.fround(Math.fround(var$19) / $this.$smallW)) * $this.$smallS)) > $this.$height3))
                    $metadata[$i] = $this.$topBlock0;
                else {
                    $metadata[$i] = $this.$mixBlockTop;
                    $mix = 1;
                }
            } else if ($depth < 4) {
                if (!$mix)
                    $metadata[$i] = $this.$fillerBlock0;
                else
                    $metadata[$i] = $this.$mixBlockFill;
            }
        }
        $k = $k + (-1) | 0;
    }
};
function rt_TerrainCanyon() {
    let a = this; rt_TerrainBase.call(a);
    a.$smallRiver = 0;
    a.$height1 = null;
    a.$heightLength = 0;
    a.$strength = 0.0;
    a.$cWidth = 0.0;
    a.$cHeigth = 0.0;
    a.$cStrength = 0.0;
    a.$base0 = 0.0;
}
let rt_TerrainCanyon__init_0 = ($this, $riverGen, $heightStrength, $canyonWidth, $canyonHeight, $canyonStrength, $baseHeight) => {
    let var$7, var$8;
    $this.$smallRiver = $riverGen;
    var$7 = $rt_createFloatArray(6);
    var$8 = var$7.data;
    var$8[0] = 5.0;
    var$8[1] = 0.5;
    var$8[2] = 12.5;
    var$8[3] = 0.5;
    var$8[4] = 18.0;
    var$8[5] = 0.5;
    $this.$height1 = var$7;
    $this.$strength = $heightStrength;
    $this.$heightLength = var$8.length;
    $this.$cWidth = $canyonWidth;
    $this.$cHeigth = $canyonHeight;
    $this.$cStrength = $canyonStrength;
    $this.$base0 = $baseHeight;
},
rt_TerrainCanyon__init_ = (var_0, var_1, var_2, var_3, var_4, var_5) => {
    let var_6 = new rt_TerrainCanyon();
    rt_TerrainCanyon__init_0(var_6, var_0, var_1, var_2, var_3, var_4, var_5);
    return var_6;
},
rt_TerrainCanyon_generateNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    let var$8, $r, var$10, $b, $hn, $sb, $cTotal, $i, var$16, $bn;
    $river = Math.fround($river * 1.2999999523162842);
    if ($river > 1.0)
        $river = 1.0;
    var$8 = $x;
    $r = Math.fround(Math.fround(var$8) / 100.0);
    var$10 = $y;
    $ocean = Math.fround(Math.fround(var$10) / 100.0);
    $perlin = $perlin;
    $r = Math.fround(ru_PerlinNoise_noise2($perlin, $r, $ocean) * 50.0);
    if ($r < (-7.400000095367432))
        $r = (-7.400000095367432);
    else if ($r > 7.400000095367432)
        $r = 7.400000095367432;
    $b = Math.fround(Math.fround(17.0 + $r) * $river);
    $hn = Math.fround(ru_PerlinNoise_noise2($perlin, Math.fround(Math.fround(var$8) / 12.0), Math.fround(Math.fround(var$10) / 12.0)) * 0.5);
    $sb = 0.0;
    if ($b > 0.0)
        $sb = Math.fround($hn * ($b < 0.0 ? 0.0 : !($b > 7.0) ? $b : 7.0));
    $b = Math.fround($b + $sb);
    $cTotal = 0.0;
    $i = 0;
    $sb = $hn * 0.20000000298023224;
    while ($i < $this.$heightLength) {
        $ocean = 0.0;
        var$16 = $this.$height1.data;
        if ($b > var$16[$i] && $border > Math.fround(Math.fround(0.6000000238418579 + Math.fround(var$16[$i] * 0.014999999664723873)) + Math.fround($sb))) {
            var$16 = $this.$height1.data;
            $ocean = var$16[$i];
            $x = $i + 1 | 0;
            $ocean = Math.fround(($b > Math.fround($ocean + var$16[$x]) ? $this.$height1.data[$x] : Math.fround($b - $this.$height1.data[$i])) * $this.$strength);
        }
        $cTotal = Math.fround($cTotal + $ocean);
        $i = $i + 2 | 0;
    }
    $bn = 0.0;
    if ($this.$smallRiver) {
        if ($b < 5.0) {
            $bn = Math.fround(5.0 - $b);
            $i = 0;
            while ($i < 3) {
                $bn = Math.fround($bn * Math.fround($bn / 4.5));
                $i = $i + 1 | 0;
            }
        }
    } else if ($b < 5.0)
        $bn = Math.fround(Math.fround(Math.fround(Math.fround(ru_PerlinNoise_noise2($perlin, Math.fround(Math.fround(var$8) / 7.0), Math.fround(Math.fround(var$10) / 7.0)) * 1.2999999523162842) + Math.fround(ru_PerlinNoise_noise2($perlin, Math.fround(Math.fround(var$8) / 15.0), Math.fround(Math.fround(var$10) / 15.0)) * 2.0)) * Math.fround(5.0 - $b)) * 0.20000000298023224);
    $border = Math.fround($b + Math.fround($cTotal - $bn));
    return Math.fround($this.$base0 + $border);
};
function rs_SurfaceCanyon() {
    let a = this; rs_SurfaceBase.call(a);
    a.$claycolor1 = null;
    a.$blockByte = 0;
    a.$grassRaise = 0;
}
let rs_SurfaceCanyon__init_ = ($this, $top, $fill, $b, $grassHeight) => {
    let $c, $perlin, $i, $n, var$9;
    rs_SurfaceBase__init_($this, $top, $fill);
    $this.$claycolor1 = $rt_createIntArray(100);
    $this.$blockByte = 0;
    $this.$grassRaise = 0;
    $this.$blockByte = $b;
    $this.$grassRaise = $grassHeight;
    $c = $rt_createIntArray(3).data;
    $c[0] = 1;
    $c[1] = 8;
    $c[2] = 0;
    $perlin = ru_NoiseSelector_createNoiseGenerator(Long_fromInt(2));
    $i = 0;
    while ($i < 100) {
        $n = $i;
        var$9 = Math.fround(Math.fround($n) / 3.0);
        $fill = $perlin;
        $n = Math.fround(Math.fround(Math.fround(ru_PerlinNoise_noise1($fill, var$9) * 3.0) + Math.fround(ru_PerlinNoise_noise1($fill, Math.fround(Math.fround($n) / 1.0)) * 0.30000001192092896)) + 1.5);
        if ($n >= 3.0)
            $n = 2.9000000953674316;
        else if ($n < 0.0)
            $n = 0.0;
        $this.$claycolor1.data[$i] = $c[$n | 0];
        $i = $i + 1 | 0;
    }
},
rs_SurfaceCanyon__init_0 = (var_0, var_1, var_2, var_3) => {
    let var_4 = new rs_SurfaceCanyon();
    rs_SurfaceCanyon__init_(var_4, var_0, var_1, var_2, var_3);
    return var_4;
},
rs_SurfaceCanyon_getClayColorForHeight = ($this, $k) => {
    let var$2;
    var$2 = $k + (-60) | 0;
    if (var$2 < 0)
        var$2 = 0;
    else if (var$2 > 99)
        var$2 = 99;
    return $this.$claycolor1.data[var$2] << 24 >> 24;
},
rs_SurfaceCanyon_paintTerrain = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    let $cliff, $k, var$17, $b, $r;
    $cliff = !(ru_CliffCalculator_calc($x, $y, $noise) > 1.2999999523162842) ? 0 : 1;
    $k = 255;
    var$17 = (($y * 16 | 0) + $x | 0) * 256 | 0;
    while ($k > (-1)) {
        $base = $blocks.data;
        $y = var$17 + $k | 0;
        $b = $base[$y];
        nmi_Blocks_$callClinit();
        if ($b === nmi_Blocks_air)
            $depth = (-1);
        else if ($b === nmi_Blocks_stone) {
            $depth = $depth + 1 | 0;
            if ($depth > (-1) && $depth < 12) {
                if ($cliff) {
                    $noise = $metadata.data;
                    $base[$y] = nmi_Blocks_stained_hardened_clay;
                    $noise[$y] = rs_SurfaceCanyon_getClayColorForHeight($this, $k);
                } else if ($depth > 4) {
                    $noise = $metadata.data;
                    $base[$y] = nmi_Blocks_stained_hardened_clay;
                    $noise[$y] = rs_SurfaceCanyon_getClayColorForHeight($this, $k);
                } else {
                    $j = $this.$grassRaise;
                    if ($k > (74 + $j | 0)) {
                        if (!aw_JavaRandom_nextInt($rand, 5))
                            $base[$y] = nmi_Blocks_dirt;
                        else if ($depth) {
                            $noise = $metadata.data;
                            $base[$y] = $this.$fillerBlock0;
                            $noise[$y] = $this.$blockByte;
                        } else {
                            $noise = $metadata.data;
                            $base[$y] = $this.$topBlock0;
                            $noise[$y] = $this.$blockByte;
                        }
                    } else if ($k < 62)
                        $base[$y] = nmi_Blocks_dirt;
                    else {
                        $i = 62 + $j | 0;
                        if ($k < $i) {
                            if ($depth)
                                $base[$y] = nmi_Blocks_dirt;
                            else
                                $base[$y] = nmi_Blocks_grass;
                        } else if ($k >= (75 + $j | 0)) {
                            if ($depth) {
                                $noise = $metadata.data;
                                $base[$y] = $this.$fillerBlock0;
                                $noise[$y] = $this.$blockByte;
                            } else {
                                $noise = $metadata.data;
                                $base[$y] = $this.$topBlock0;
                                $noise[$y] = $this.$blockByte;
                            }
                        } else if ($depth) {
                            $noise = $metadata.data;
                            $base[$y] = $this.$fillerBlock0;
                            $noise[$y] = $this.$blockByte;
                        } else {
                            $r = Math.fround(Math.fround($k - $i | 0) / 2.0) | 0;
                            if (!aw_JavaRandom_nextInt($rand, $r + 1 | 0))
                                $base[$y] = nmi_Blocks_grass;
                            else if (!aw_JavaRandom_nextInt($rand, (Math.fround(Math.fround($r) / 2.0) | 0) + 1 | 0))
                                $base[$y] = nmi_Blocks_dirt;
                            else {
                                $noise = $metadata.data;
                                $base[$y] = $this.$topBlock0;
                                $noise[$y] = $this.$blockByte;
                            }
                        }
                    }
                }
            } else if ($k > 63) {
                $noise = $metadata.data;
                $base[$y] = nmi_Blocks_stained_hardened_clay;
                $noise[$y] = rs_SurfaceCanyon_getClayColorForHeight($this, $k);
            }
        }
        $k = $k + (-1) | 0;
    }
},
rt_TerrainMesa = $rt_classWithoutFields(rt_TerrainBase),
rt_TerrainMesa_generateNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    let $w, $bnh, var$10, $b, $hn, $sb, $c1, $c2, $bn;
    $w = $x;
    $bnh = Math.fround(Math.fround($w) / 130.0);
    var$10 = $y;
    $ocean = Math.fround(Math.fround(var$10) / 130.0);
    $cell = $perlin;
    $b = Math.fround(Math.fround(ru_PerlinNoise_noise2($cell, $bnh, $ocean) * 50.0) * $river);
    $bnh = Math.fround($b * Math.fround($b / 40.0));
    $hn = ru_PerlinNoise_noise2($cell, Math.fround(Math.fround($w) / 12.0), Math.fround(Math.fround(var$10) / 12.0));
    $sb = 0.0;
    if ($bnh > 2.0) {
        $river = Math.fround(Math.fround($bnh - 2.0) / 2.0);
        if ($river < 0.0)
            $river = 0.0;
        else if ($river > 5.5)
            $river = 5.5;
        $sb = Math.fround($hn * $river);
    }
    $sb = Math.fround($bnh + $sb);
    if ($sb < 0.10000000149011612)
        $sb = 0.10000000149011612;
    $c1 = 0.0;
    if ($sb > 1.0)
        $c1 = Math.fround(($sb > 5.5 ? 4.5 : Math.fround($sb - 1.0)) * 3.0);
    $c2 = 0.0;
    if ($sb > 5.5 && $border > Math.fround(0.949999988079071 + Math.fround($hn * 0.09000000357627869)))
        $c2 = Math.fround(($sb > 6.0 ? 0.5 : Math.fround($sb - 5.5)) * 35.0);
    $bn = 0.0;
    if ($sb < 7.0) {
        $bnh = Math.fround(5.0 - $sb);
        $bn = Math.fround(Math.fround($bn + Math.fround(ru_PerlinNoise_noise2($cell, Math.fround(Math.fround($w) / 70.0), Math.fround(Math.fround(var$10) / 70.0)) * Math.fround($bnh * 0.4000000059604645))) + Math.fround(ru_PerlinNoise_noise2($cell, Math.fround(Math.fround($w) / 20.0), Math.fround(Math.fround(var$10) / 20.0)) * Math.fround($bnh * 0.30000001192092896)));
    }
    $w = Math.fround(ru_PerlinNoise_noise2($cell, Math.fround(Math.fround($w) / 80.0), Math.fround(Math.fround(var$10) / 80.0)) * 25.0);
    $ocean = Math.fround($w * Math.fround($w / 25.0));
    return Math.fround(74.0 + Math.fround($sb + Math.fround(Math.fround(Math.fround($c1 + $c2) + $bn) - $ocean)));
};
function rs_SurfaceDesertMountain() {
    let a = this; rs_SurfaceBase.call(a);
    a.$beach3 = 0;
    a.$beachBlock2 = null;
    a.$min5 = 0.0;
    a.$sCliff1 = 0.0;
    a.$sHeight = 0.0;
    a.$sStrength1 = 0.0;
    a.$cCliff1 = 0.0;
}
let rs_SurfaceDesertMountain__init_ = ($this, $top, $fill, $genBeach, $genBeachBlock, $minCliff, $stoneCliff, $stoneHeight, $stoneStrength, $clayCliff) => {
    rs_SurfaceBase__init_($this, $top, $fill);
    $this.$sCliff1 = 1.5;
    $this.$sHeight = 60.0;
    $this.$sStrength1 = 65.0;
    $this.$cCliff1 = 1.5;
    $this.$beach3 = $genBeach;
    $this.$beachBlock2 = $genBeachBlock;
    $this.$min5 = $minCliff;
    $this.$sCliff1 = $stoneCliff;
    $this.$sHeight = $stoneHeight;
    $this.$sStrength1 = $stoneStrength;
    $this.$cCliff1 = $clayCliff;
},
rs_SurfaceDesertMountain__init_0 = (var_0, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8) => {
    let var_9 = new rs_SurfaceDesertMountain();
    rs_SurfaceDesertMountain__init_(var_9, var_0, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8);
    return var_9;
},
rs_SurfaceDesertMountain_paintTerrain = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    let $c, $cliff, $gravel, $k, var$19, var$20, $b, var$22, $p, var$24;
    $c = ru_CliffCalculator_calc($x, $y, $noise);
    $cliff = 0;
    $gravel = 0;
    $k = 255;
    $x = (($y * 16 | 0) + $x | 0) * 256 | 0;
    var$19 = $i;
    var$20 = $j;
    while ($k > (-1)) {
        $base = $blocks.data;
        $i = $x + $k | 0;
        $b = $base[$i];
        nmi_Blocks_$callClinit();
        if ($b === nmi_Blocks_air)
            $depth = (-1);
        else {
            $world = nmi_Blocks_stone;
            if ($b === $world) {
                $depth = $depth + 1 | 0;
                if (!$depth) {
                    $y = $rt_compare($k, 63);
                    if ($y < 0 && $this.$beach3)
                        $gravel = 1;
                    var$22 = Math.fround(Math.fround(var$19) / 8.0);
                    $p = Math.fround(Math.fround(var$20) / 8.0);
                    var$24 = $k;
                    $river = Math.fround(Math.fround(var$24) / 8.0);
                    $p = Math.fround(ru_PerlinNoise_noise3($perlin, var$22, $p, $river) * 0.5);
                    if ($c > $this.$min5 && $c > Math.fround(Math.fround($this.$sCliff1 - Math.fround(Math.fround(Math.fround(var$24) - $this.$sHeight) / $this.$sStrength1)) + $p))
                        $cliff = 1;
                    if ($c > $this.$cCliff1)
                        $cliff = 2;
                    if ($cliff == 1)
                        $base[$i] = aw_JavaRandom_nextInt($rand, 3) ? nmi_Blocks_stone : nmi_Blocks_cobblestone;
                    else if ($cliff == 2) {
                        $noise = $metadata.data;
                        $base[$i] = nmi_Blocks_stained_hardened_clay;
                        $noise[$i] = 9;
                    } else if ($y >= 0)
                        $base[$i] = $this.$topBlock0;
                    else if ($this.$beach3) {
                        $base[$i] = $this.$beachBlock2;
                        $gravel = 1;
                    } else if ($k >= 62)
                        $base[$i] = $this.$topBlock0;
                    else
                        $base[$i] = $this.$fillerBlock0;
                } else if ($depth < 6) {
                    if ($cliff == 1)
                        $base[$i] = $world;
                    else if ($cliff == 2) {
                        $noise = $metadata.data;
                        $base[$i] = nmi_Blocks_stained_hardened_clay;
                        $noise[$i] = 9;
                    } else if (!$gravel)
                        $base[$i] = $this.$fillerBlock0;
                    else
                        $base[$i] = $this.$beachBlock2;
                }
            }
        }
        $k = $k + (-1) | 0;
    }
},
rt_TerrainDunes = $rt_classWithoutFields(rt_TerrainBase),
rt_TerrainDunes_generateNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    let var$8, var$9, var$10, $st, $h, $d;
    var$8 = $x;
    $ocean = Math.fround(Math.fround(var$8) / 160.0);
    var$9 = $y;
    $border = Math.fround(Math.fround(var$9) / 160.0);
    var$10 = $perlin;
    $st = Math.fround(Math.fround(ru_PerlinNoise_noise2(var$10, $ocean, $border) + 0.3799999952316284) * 35.0);
    if ($st < 0.20000000298023224)
        $st = 0.20000000298023224;
    $h = Math.fround(Math.fround(ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround(var$8) / 60.0), Math.fround(Math.fround(var$9) / 60.0)) * $st) * 2.0);
    if ($h > 0.0)
        $h = Math.fround( -$h);
    $border = Math.fround($h + $st);
    $border = Math.fround(Math.fround($border * Math.fround($border / 50.0)) + $st);
    if ($border < 10.0) {
        $d = Math.fround(Math.fround($border - 10.0) / 2.0);
        if ($d > 4.0)
            $d = 4.0;
        $border = Math.fround(Math.fround(Math.fround($border + Math.fround(ru_CellNoise_noise($cell, $x / 25.0, $y / 25.0, 1.0) * $d)) + Math.fround(ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround(var$8) / 30.0), Math.fround(Math.fround(var$9) / 30.0)) * $d)) + Math.fround(Math.fround(ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround(var$8) / 14.0), Math.fround(Math.fround(var$9) / 14.0)) * $d) * 0.5));
    }
    return Math.fround(70.0 + Math.fround($border * $river));
};
function rs_SurfaceDesert() {
    let a = this; rs_SurfaceBase.call(a);
    a.$cliffBlock10 = null;
    a.$cliffBlock2 = null;
    a.$bottomBlock0 = null;
}
function rs_SurfaceDesertOasis() {
    let a = this; rs_SurfaceBase.call(a);
    a.$cliffBlock1 = null;
    a.$cliffBlock22 = null;
    a.$sandMetadata = 0;
    a.$cliffType = 0;
}
let rs_SurfaceDesertOasis__init_ = ($this, $top, $filler, $cliff1, $cliff2, $metadata, $cliff) => {
    rs_SurfaceBase__init_($this, $top, $filler);
    $this.$cliffBlock1 = $cliff1;
    $this.$cliffBlock22 = $cliff2;
    $this.$sandMetadata = $metadata;
    $this.$cliffType = $cliff;
},
rs_SurfaceDesertOasis__init_0 = (var_0, var_1, var_2, var_3, var_4, var_5) => {
    let var_6 = new rs_SurfaceDesertOasis();
    rs_SurfaceDesertOasis__init_(var_6, var_0, var_1, var_2, var_3, var_4, var_5);
    return var_6;
},
rs_SurfaceDesertOasis_paintTerrain = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    let $cliff, $dirt, $k, var$18, $c, $b, var$21;
    $cliff = !(ru_CliffCalculator_calc($x, $y, $noise) > 1.2999999523162842) ? 0 : 1;
    $dirt = 0;
    $k = 255;
    $x = (($y * 16 | 0) + $x | 0) * 256 | 0;
    var$18 = $i;
    $c = $j;
    while ($k > (-1)) {
        $base = $blocks.data;
        $j = $x + $k | 0;
        $b = $base[$j];
        nmi_Blocks_$callClinit();
        if ($b === nmi_Blocks_air)
            $depth = (-1);
        else if ($b === nmi_Blocks_stone) {
            $depth = $depth + 1 | 0;
            if ($cliff) {
                if ($this.$cliffType == 1) {
                    if ($depth < 6) {
                        $noise = $metadata.data;
                        $base[$j] = $this.$cliffBlock1;
                        $noise[$j] = 14;
                    }
                } else if ($depth > (-1) && $depth < 2)
                    $base[$j] = aw_JavaRandom_nextInt($rand, 3) ? $this.$cliffBlock1 : $this.$cliffBlock22;
                else if ($depth < 10)
                    $base[$j] = $this.$cliffBlock1;
            } else if ($depth < 6) {
                if (!$depth && $k > 61) {
                    var$21 = Math.fround(Math.fround(var$18) / 12.0);
                    $river = Math.fround(Math.fround($c) / 12.0);
                    if (ru_PerlinNoise_noise2($perlin, var$21, $river) > Math.fround((-0.30000001192092896) + Math.fround(Math.fround(Math.fround($k) - 61.0) / 15.0))) {
                        $dirt = 1;
                        $base[$j] = $this.$topBlock0;
                    } else {
                        $noise = $metadata.data;
                        $base[$j] = nmi_Blocks_sand;
                        $noise[$j] = $this.$sandMetadata;
                    }
                } else if ($depth >= 4) {
                    if (!$dirt)
                        $base[$j] = nmi_Blocks_sandstone;
                } else if ($dirt)
                    $base[$j] = $this.$fillerBlock0;
                else {
                    $noise = $metadata.data;
                    $base[$j] = nmi_Blocks_sand;
                    $noise[$j] = $this.$sandMetadata;
                }
            }
        }
        $k = $k + (-1) | 0;
    }
};
function rs_SurfaceRedDesert() {
    let a = this; rs_SurfaceBase.call(a);
    a.$cliffBlock14 = null;
    a.$bottomBlock = null;
}
function rs_SurfaceMesa() {
    let a = this; rs_SurfaceBase.call(a);
    a.$claycolor0 = null;
    a.$blockByte0 = 0;
}
let rs_SurfaceMesa_getClayColorForHeight = ($this, $k) => {
    let var$2;
    var$2 = $k + (-60) | 0;
    if (var$2 < 0)
        var$2 = 0;
    else if (var$2 > 99)
        var$2 = 99;
    return $this.$claycolor0.data[var$2] << 24 >> 24;
},
rs_SurfaceMesa_paintTerrain = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    let $cliff, $k, $b;
    $cliff = !(ru_CliffCalculator_calc($x, $y, $noise) > 1.2999999523162842) ? 0 : 1;
    $k = 255;
    $x = (($y * 16 | 0) + $x | 0) * 256 | 0;
    while ($k > (-1)) {
        a: {
            $base = $blocks.data;
            $y = $x + $k | 0;
            $b = $base[$y];
            nmi_Blocks_$callClinit();
            if ($b === nmi_Blocks_air)
                $depth = (-1);
            else if ($b === nmi_Blocks_stone) {
                $depth = $depth + 1 | 0;
                if ($depth > (-1) && $depth < 12) {
                    if ($cliff) {
                        $noise = $metadata.data;
                        $base[$y] = nmi_Blocks_stained_hardened_clay;
                        $noise[$y] = rs_SurfaceMesa_getClayColorForHeight($this, $k);
                        break a;
                    }
                    if ($depth > 4) {
                        $noise = $metadata.data;
                        $base[$y] = nmi_Blocks_stained_hardened_clay;
                        $noise[$y] = rs_SurfaceMesa_getClayColorForHeight($this, $k);
                        break a;
                    }
                    if ($k > 77) {
                        if (!aw_JavaRandom_nextInt($rand, 5)) {
                            $base[$y] = nmi_Blocks_dirt;
                            break a;
                        }
                        if ($depth) {
                            $noise = $metadata.data;
                            $base[$y] = $this.$fillerBlock0;
                            $noise[$y] = $this.$blockByte0;
                            break a;
                        }
                        $noise = $metadata.data;
                        $base[$y] = $this.$topBlock0;
                        $noise[$y] = $this.$blockByte0;
                        break a;
                    }
                    if ($k < 69) {
                        $base[$y] = nmi_Blocks_dirt;
                        break a;
                    }
                    if ($k >= 78) {
                        if ($depth) {
                            $noise = $metadata.data;
                            $base[$y] = $this.$fillerBlock0;
                            $noise[$y] = $this.$blockByte0;
                            break a;
                        }
                        $noise = $metadata.data;
                        $base[$y] = $this.$topBlock0;
                        $noise[$y] = $this.$blockByte0;
                        break a;
                    }
                    if ($depth) {
                        $noise = $metadata.data;
                        $base[$y] = $this.$fillerBlock0;
                        $noise[$y] = $this.$blockByte0;
                        break a;
                    }
                    if ($k < 72 && !aw_JavaRandom_nextInt($rand, ($k - 69 | 0) + 1 | 0)) {
                        $base[$y] = nmi_Blocks_dirt;
                        break a;
                    }
                    if (!aw_JavaRandom_nextInt($rand, 5)) {
                        $base[$y] = nmi_Blocks_dirt;
                        break a;
                    }
                    $noise = $metadata.data;
                    $base[$y] = $this.$topBlock0;
                    $noise[$y] = $this.$blockByte0;
                } else if ($k > 63) {
                    $noise = $metadata.data;
                    $base[$y] = nmi_Blocks_stained_hardened_clay;
                    $noise[$y] = rs_SurfaceMesa_getClayColorForHeight($this, $k);
                }
            }
        }
        $k = $k + (-1) | 0;
    }
};
function rs_SurfaceGrassCanyon() {
    rs_SurfaceBase.call(this);
    this.$claycolor = 0;
}
function rs_SurfaceIslandMountainStone() {
    let a = this; rs_SurfaceBase.call(a);
    a.$beach0 = 0;
    a.$beachBlock1 = null;
    a.$min6 = 0.0;
    a.$sCliff3 = 0.0;
    a.$sHeight3 = 0.0;
    a.$sStrength3 = 0.0;
    a.$cCliff3 = 0.0;
}
let rs_SurfaceIslandMountainStone_paintTerrain = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    let $c, $cliff, $gravel, $k, var$19, var$20, $b, var$22, $p, var$24;
    $c = ru_CliffCalculator_calc($x, $y, $noise);
    $cliff = 0;
    $gravel = 0;
    $k = 255;
    $x = (($y * 16 | 0) + $x | 0) * 256 | 0;
    var$19 = $i;
    var$20 = $j;
    while ($k > (-1)) {
        $base = $blocks.data;
        $j = $x + $k | 0;
        $b = $base[$j];
        nmi_Blocks_$callClinit();
        if ($b === nmi_Blocks_air)
            $depth = (-1);
        else {
            $world = nmi_Blocks_stone;
            if ($b === $world) {
                $depth = $depth + 1 | 0;
                if (!$depth) {
                    if ($k < $this.$beach0)
                        $gravel = 1;
                    var$22 = Math.fround(Math.fround(var$19) / 8.0);
                    $p = Math.fround(Math.fround(var$20) / 8.0);
                    var$24 = $k;
                    $river = Math.fround(Math.fround(var$24) / 8.0);
                    $p = Math.fround(ru_PerlinNoise_noise3($perlin, var$22, $p, $river) * 0.5);
                    if ($c > $this.$min6 && $c > Math.fround(Math.fround($this.$sCliff3 - Math.fround(Math.fround(Math.fround(var$24) - $this.$sHeight3) / $this.$sStrength3)) + $p))
                        $cliff = 1;
                    if ($c > $this.$cCliff3)
                        $cliff = 2;
                    if ($cliff == 1)
                        $base[$j] = aw_JavaRandom_nextInt($rand, 3) ? nmi_Blocks_stone : nmi_Blocks_cobblestone;
                    else if ($cliff == 2) {
                        $noise = $metadata.data;
                        $base[$j] = nmi_Blocks_stained_hardened_clay;
                        $noise[$j] = 9;
                    } else if ($k >= $this.$beach0)
                        $base[$j] = $this.$topBlock0;
                    else {
                        $base[$j] = $this.$beachBlock1;
                        $gravel = 1;
                    }
                } else if ($depth < 6) {
                    if ($cliff == 1)
                        $base[$j] = $world;
                    else if ($cliff == 2) {
                        $noise = $metadata.data;
                        $base[$j] = nmi_Blocks_stained_hardened_clay;
                        $noise[$j] = 9;
                    } else if (!$gravel)
                        $base[$j] = $this.$fillerBlock0;
                    else
                        $base[$j] = $this.$beachBlock1;
                }
            }
        }
        $k = $k + (-1) | 0;
    }
},
jl_NullPointerException = $rt_classWithoutFields(jl_RuntimeException),
otjc_JSString = $rt_classWithoutFields(),
rm_LavaCaveLandmark = $rt_classWithoutFields(),
rm_LavaCaveLandmark_surfaceHeight = ($perlin, $localX, $localZ, $underlyingHeight) => {
    let $x, $z, $distance, $cone, $vent, $subtleRim;
    $x = rm_LavaCaveLandmark_warpedX($perlin, $localX, $localZ);
    $z = rm_LavaCaveLandmark_warpedZ($perlin, $localX, $localZ);
    $distance = Math.fround(jl_Math_sqrt(Math.fround(Math.fround($x * $x) + Math.fround($z * $z))));
    if (!($distance >= 65.0) && !($underlyingHeight < 63.0)) {
        $cone = Math.fround(rm_LavaCaveLandmark_smoothstep(Math.fround(1.0 - Math.fround($distance / 65.0))) * 20.0);
        $vent = rm_LavaCaveLandmark_smoothstep(Math.fround(1.0 - Math.fround($distance / 18.0)));
        $subtleRim = Math.fround(jl_Math_max(0.0, Math.fround(1.0 - Math.fround(jl_Math_abs(Math.fround($distance - 16.0)) / 5.0))) * 2.5);
        return Math.fround(Math.fround($underlyingHeight + Math.fround($cone * Math.fround(1.0 - $vent))) + $subtleRim);
    }
    return $underlyingHeight;
},
rm_LavaCaveLandmark_isMarkerBiome = ($perlin, $localX, $localZ) => {
    let var$4;
    var$4 = rm_LavaCaveLandmark_warpedX($perlin, $localX, $localZ);
    $localX = rm_LavaCaveLandmark_warpedZ($perlin, $localX, $localZ);
    return !(Math.fround(Math.fround(var$4 * var$4) + Math.fround($localX * $localX)) < 625.0) ? 0 : 1;
},
rm_LavaCaveLandmark_carveColumn = ($blocks, $metadata, $localX, $localZ, $worldX, $worldZ, $landmarkX, $landmarkZ, $perlin, $cell, $cellSamples) => {
    let $x, $z, $distance, $main, var$16, $column, $surface, $drip, $funnelRadius, var$21, $networkWarpX, $networkWarpZ, $edgeDistance, $tunnelRadius, $tunnel, $tunnelCenter, $horizontal, $tunnelHalfHeight, $tunnelFloor, $tunnelCeiling, $roughness, $ceiling, $localLavaLevel, $radial, $dome, $floor, $stalactite, $channelBlend, $y, $top, $index, $ceilingGlow, $glowstonePatch, $isolatedLavaSource, $height, $y_0, $vertical;
    $x = rm_LavaCaveLandmark_warpedX($perlin, $landmarkX, $landmarkZ);
    $z = rm_LavaCaveLandmark_warpedZ($perlin, $landmarkX, $landmarkZ);
    $distance = Math.fround(jl_Math_sqrt(Math.fround(Math.fround($x * $x) + Math.fround($z * $z))));
    $main = !($distance < 88.0) ? 0 : 1;
    var$16 = $cellSamples.data;
    $column = (($localX * 16 | 0) + $localZ | 0) * 256 | 0;
    $surface = rm_LavaCaveLandmark_findSurface($blocks, $column);
    $drip = $worldX;
    $landmarkX = Math.fround(Math.fround(Math.fround($drip) + 1700.0) / 130.0);
    $funnelRadius = $worldZ;
    $landmarkZ = Math.fround(Math.fround(Math.fround($funnelRadius) - 900.0) / 130.0);
    var$21 = $perlin;
    $networkWarpX = Math.fround($x + Math.fround(ru_PerlinNoise_noise2(var$21, $landmarkX, $landmarkZ) * 24.0));
    $networkWarpZ = Math.fround($z + Math.fround(ru_PerlinNoise_noise2(var$21, Math.fround(Math.fround(Math.fround($drip) - 2300.0) / 130.0), Math.fround(Math.fround(Math.fround($funnelRadius) + 1100.0) / 130.0)) * 24.0));
    ru_CellNoise_sampleTwo2D($cell, Math.fround($networkWarpX / 108.0), Math.fround($networkWarpZ / 108.0), 1.0, $cellSamples);
    $edgeDistance = Math.fround(Math.fround(var$16[2] - var$16[0]) * 108.0);
    $tunnelRadius = Math.fround(4.0 + Math.fround(rm_LavaCaveLandmark_smoothstep(Math.fround(1.0 - Math.fround($distance / 320.0))) * 19.0));
    $tunnel = $distance < 320.0 && $edgeDistance < $tunnelRadius ? 1 : 0;
    if (!$main && !$tunnel)
        return;
    $tunnelCenter = Math.fround(Math.fround(29.0 + Math.fround(ru_PerlinNoise_noise2(var$21, Math.fround(Math.fround($drip) / 105.0), Math.fround(Math.fround($funnelRadius) / 105.0)) * 2.200000047683716)) + Math.fround(ru_PerlinNoise_noise2(var$21, Math.fround(Math.fround($drip) / 41.0), Math.fround(Math.fround($funnelRadius) / 41.0)) * 1.100000023841858));
    $horizontal = Math.fround($edgeDistance / $tunnelRadius);
    $networkWarpX = $horizontal * $horizontal;
    $tunnelHalfHeight = Math.fround($tunnelRadius * Math.fround(jl_Math_sqrt(jl_Math_max(0.0, Math.fround(1.0 - Math.fround($networkWarpX))))));
    $tunnelFloor = jl_Math_min0(Math.fround($tunnelCenter - $tunnelHalfHeight), 23.0);
    $tunnelCeiling = jl_Math_max(Math.fround($tunnelCenter + $tunnelHalfHeight), 29.0);
    $roughness = Math.fround(Math.fround(ru_PerlinNoise_noise2(var$21, Math.fround(Math.fround($drip) / 13.0), Math.fround(Math.fround($funnelRadius) / 13.0)) * 2.200000047683716) + Math.fround(ru_PerlinNoise_noise2(var$21, Math.fround(Math.fround($drip) / 37.0), Math.fround(Math.fround($funnelRadius) / 37.0)) * 2.799999952316284));
    if (!$main) {
        $ceiling = Math.fround($tunnelCeiling + Math.fround($roughness * 0.25));
        $localLavaLevel = 25;
    } else {
        $radial = jl_Math_min0(1.0, Math.fround($distance / 88.0));
        $dome = Math.fround(1.0 - rm_LavaCaveLandmark_smootherstep($radial));
        $floor = Math.fround(Math.fround(11.0 + Math.fround(rm_LavaCaveLandmark_smootherstep($radial) * 21.0)) + Math.fround($roughness * 0.30000001192092896));
        $stalactite = Math.fround(Math.fround(jl_Math_pow(jl_Math_max(0.0, Math.fround(Math.fround(ru_PerlinNoise_noise2(var$21, Math.fround(Math.fround(Math.fround($drip) + 947.0) / 8.0), Math.fround(Math.fround(Math.fround($funnelRadius) - 613.0) / 8.0)) + Math.fround(ru_PerlinNoise_noise2(var$21, Math.fround(Math.fround($drip) / 21.0), Math.fround(Math.fround($funnelRadius) / 21.0)) * 0.3499999940395355)) - 0.47999998927116394)), 2.0)) * 16.0);
        $ceiling = Math.fround(Math.fround(45.0 + Math.fround($dome * 29.0)) + $roughness);
        $landmarkX = $surface;
        $ceiling = Math.fround(jl_Math_min0($ceiling, Math.fround(Math.fround($landmarkX) - 8.0)) - $stalactite);
        $localLavaLevel = 25;
        if (!$tunnel)
            $tunnelFloor = $floor;
        else {
            $channelBlend = rm_LavaCaveLandmark_smootherstep(Math.fround(jl_Math_sqrt(jl_Math_max(0.0, Math.fround(1.0 - Math.fround($networkWarpX))))));
            $tunnelFloor = Math.fround($floor + Math.fround(Math.fround(jl_Math_min0($floor, $tunnelFloor) - $floor) * $channelBlend));
            $ceiling = Math.fround($ceiling + Math.fround(Math.fround(jl_Math_max($ceiling, jl_Math_min0(Math.fround($tunnelCeiling + Math.fround($roughness * 0.25)), Math.fround(Math.fround($landmarkX) - 8.0))) - $ceiling) * $channelBlend));
        }
    }
    $y = jl_Math_max0(5, jl_Math_ceil($tunnelFloor) | 0);
    $top = jl_Math_min(jl_Math_min(250, jl_Math_floor($ceiling) | 0), $surface - 2 | 0);
    if ($top < $y)
        return;
    while ($y <= $top) {
        $index = $column + $y | 0;
        if ($main && rm_LavaCaveLandmark_isBoulder($x, $z, $y)) {
            $cellSamples = $blocks.data;
            nmi_Blocks_$callClinit();
            $cellSamples[$index] = nmi_Blocks_obsidian;
        } else {
            if ($y > $localLavaLevel) {
                nmi_Blocks_$callClinit();
                $perlin = nmi_Blocks_air;
            } else {
                nmi_Blocks_$callClinit();
                $perlin = nmi_Blocks_lava;
            }
            $blocks.data[$index] = $perlin;
        }
        $metadata.data[$index] = 0;
        $y = $y + 1 | 0;
    }
    $blocks = $blocks.data;
    $localX = $column + $top | 0;
    $localZ = $localX + 1 | 0;
    if ($blocks[$localZ] instanceof nmb_BlockFalling) {
        $cellSamples = $metadata.data;
        nmi_Blocks_$callClinit();
        $blocks[$localX] = nmi_Blocks_stone;
        $cellSamples[$localX] = 0;
    }
    $ceilingGlow = Math.fround(ru_PerlinNoise_noise2(var$21, Math.fround(Math.fround(Math.fround($drip) - 823.0) / 9.0), Math.fround(Math.fround(Math.fround($funnelRadius) + 521.0) / 9.0)) + Math.fround(ru_PerlinNoise_noise2(var$21, Math.fround(Math.fround(Math.fround($drip) + 191.0) / 24.0), Math.fround(Math.fround(Math.fround($funnelRadius) - 337.0) / 24.0)) * 0.44999998807907104));
    $glowstonePatch = $main && $distance < 80.0 && $ceilingGlow > 0.6800000071525574 ? 1 : 0;
    if ($glowstonePatch && ($top + 1 | 0) < $surface) {
        $cellSamples = $metadata.data;
        nmi_Blocks_$callClinit();
        $blocks[$localZ] = nmi_Blocks_glowstone;
        $cellSamples[$localZ] = 0;
    }
    $drip = ru_PerlinNoise_noise2(var$21, Math.fround(Math.fround(Math.fround($drip) + 411.0) / 4.0), Math.fround(Math.fround(Math.fround($funnelRadius) - 733.0) / 4.0));
    $isolatedLavaSource = !($worldX & 1) && !($worldZ & 1) && !jl_Math_floorMod(rm_LavaCaveLandmark_coordinateHash($worldX, $worldZ), 10) && $drip > 0.18000000715255737 ? 1 : 0;
    if (!$glowstonePatch && $isolatedLavaSource && ($top + 2 | 0) < $surface) {
        $cellSamples = $metadata.data;
        nmi_Blocks_$callClinit();
        $blocks[$localZ] = nmi_Blocks_lava;
        $cellSamples[$localZ] = 0;
    }
    a: {
        if ($distance < 28.0 && $surface >= 63 && $surface > $top) {
            $height = jl_Math_max0(1, $surface - $top | 0);
            $y = $top + 1 | 0;
            $landmarkZ = $height;
            $y_0 = $y;
            while ($y_0 <= $surface) {
                $vertical = Math.fround(Math.fround($y_0 - $top | 0) / Math.fround($landmarkZ));
                if ($distance < ($vertical < 0.5799999833106995 ? Math.fround(28.0 + Math.fround((-20.0) * rm_LavaCaveLandmark_smootherstep(Math.fround($vertical / 0.5799999833106995)))) : Math.fround(8.0 + Math.fround(6.0 * rm_LavaCaveLandmark_smootherstep(Math.fround(Math.fround($vertical - 0.5799999833106995) / 0.41999998688697815)))))) {
                    $cellSamples = $metadata.data;
                    $localX = $column + $y_0 | 0;
                    nmi_Blocks_$callClinit();
                    $blocks[$localX] = nmi_Blocks_air;
                    $cellSamples[$localX] = 0;
                }
                $y_0 = $y_0 + 1 | 0;
            }
            while (true) {
                if ($y >= $surface)
                    break a;
                $localX = $column + $y | 0;
                $perlin = $blocks[$localX];
                nmi_Blocks_$callClinit();
                if ($perlin === nmi_Blocks_air) {
                    $localX = $localX + 1 | 0;
                    if ($blocks[$localX] instanceof nmb_BlockFalling) {
                        $cellSamples = $metadata.data;
                        $blocks[$localX] = nmi_Blocks_stone;
                        $cellSamples[$localX] = 0;
                    }
                }
                $y = $y + 1 | 0;
            }
        }
    }
},
rm_LavaCaveLandmark_coordinateHash = ($x, $z) => {
    let $hash;
    $hash = $rt_imul($x, 522133279) ^ $rt_imul($z, 73244475);
    $x = $rt_imul($hash ^ ($hash >>> 16 | 0), 73244475);
    return $x ^ ($x >>> 16 | 0);
},
rm_LavaCaveLandmark_findSurface = ($blocks, $column) => {
    let $surface, var$4, var$5, var$6;
    $surface = 255;
    while ($surface > 1) {
        var$4 = $blocks.data;
        var$5 = $column + $surface | 0;
        var$6 = var$4[var$5];
        nmi_Blocks_$callClinit();
        if (var$6 !== nmi_Blocks_air && var$4[var$5] !== null)
            break;
        $surface = $surface + (-1) | 0;
    }
    return $surface;
},
rm_LavaCaveLandmark_isBoulder = ($x, $z, $y) => {
    let var$4, var$5, var$6;
    var$4 = Math.fround($x + 19.0);
    var$5 = Math.fround($z - 7.0);
    var$6 = $y;
    return !rm_LavaCaveLandmark_ellipsoid(var$4, var$5, Math.fround(Math.fround(var$6) - 26.0), 7.0, 6.0) && !rm_LavaCaveLandmark_ellipsoid(Math.fround($x - 14.0), Math.fround($z + 18.0), Math.fround(Math.fround(var$6) - 25.0), 6.0, 5.0) && !rm_LavaCaveLandmark_ellipsoid(Math.fround($x - 27.0), Math.fround($z - 11.0), Math.fround(Math.fround(var$6) - 24.0), 5.0, 6.0) && !rm_LavaCaveLandmark_ellipsoid(Math.fround($x + 5.0), Math.fround($z + 25.0), Math.fround(Math.fround(var$6) - 25.0), 4.5, 5.0) ? 0 : 1;
},
rm_LavaCaveLandmark_ellipsoid = ($x, $z, $y, $radius, $height) => {
    return !(Math.fround(Math.fround(Math.fround(Math.fround($x * $x) + Math.fround($z * $z)) / Math.fround($radius * $radius)) + Math.fround(Math.fround($y * $y) / Math.fround($height * $height))) <= 1.0) ? 0 : 1;
},
rm_LavaCaveLandmark_warpedX = ($perlin, $x, $z) => {
    let $anchor, var$5, var$6, var$7;
    $anchor = rm_LavaCaveLandmark_smoothstep(Math.fround(Math.fround(jl_Math_sqrt(Math.fround(Math.fround($x * $x) + Math.fround($z * $z)))) / 48.0));
    var$5 = Math.fround(Math.fround($x + 1300.0) / 175.0);
    var$6 = Math.fround(Math.fround($z - 700.0) / 175.0);
    var$7 = $perlin;
    return Math.fround($x + Math.fround(Math.fround(Math.fround(ru_PerlinNoise_noise2(var$7, var$5, var$6) * 34.0) + Math.fround(ru_PerlinNoise_noise2(var$7, Math.fround(Math.fround($x - 170.0) / 58.0), Math.fround(Math.fround($z + 290.0) / 58.0)) * 14.0)) * $anchor));
},
rm_LavaCaveLandmark_warpedZ = ($perlin, $x, $z) => {
    let $anchor, var$5, var$6, var$7;
    $anchor = rm_LavaCaveLandmark_smoothstep(Math.fround(Math.fround(jl_Math_sqrt(Math.fround(Math.fround($x * $x) + Math.fround($z * $z)))) / 48.0));
    var$5 = Math.fround(Math.fround($x - 2100.0) / 175.0);
    var$6 = Math.fround(Math.fround($z + 1900.0) / 175.0);
    var$7 = $perlin;
    return Math.fround($z + Math.fround(Math.fround(Math.fround(ru_PerlinNoise_noise2(var$7, var$5, var$6) * 34.0) + Math.fround(ru_PerlinNoise_noise2(var$7, Math.fround(Math.fround($x + 370.0) / 58.0), Math.fround(Math.fround($z - 510.0) / 58.0)) * 14.0)) * $anchor));
},
rm_LavaCaveLandmark_smoothstep = $value => {
    $value = jl_Math_max(0.0, jl_Math_min0(1.0, $value));
    return Math.fround(Math.fround($value * $value) * Math.fround(3.0 - Math.fround(2.0 * $value)));
},
rm_LavaCaveLandmark_smootherstep = $value => {
    let var$2;
    var$2 = jl_Math_max(0.0, jl_Math_min0(1.0, $value));
    return Math.fround(Math.fround(Math.fround(var$2 * var$2) * var$2) * Math.fround(Math.fround(var$2 * Math.fround(Math.fround(var$2 * 6.0) - 15.0)) + 10.0));
},
rc_SettingsConfig = $rt_classWithoutFields(),
rc_SettingsConfig_enableCobblestoneBoulders = 0,
rc_SettingsConfig_enableFlightSpeedCommand = 0,
rc_SettingsConfig_generateCaves = 0,
rc_SettingsConfig_generateEmeralds = 0,
rc_SettingsConfig_generateMineshafts = 0,
rc_SettingsConfig_generateUndergroundLakes = 0,
rc_SettingsConfig_generateUndergroundLavaLakes = 0,
rc_SettingsConfig_generateVillages = 0,
rc_SettingsConfig_$callClinit = () => {
    rc_SettingsConfig_$callClinit = $rt_eraseClinit(rc_SettingsConfig);
    rc_SettingsConfig__clinit_();
},
rc_SettingsConfig__clinit_ = () => {
    rc_SettingsConfig_enableCobblestoneBoulders = 1;
    rc_SettingsConfig_enableFlightSpeedCommand = 1;
    rc_SettingsConfig_generateCaves = 1;
    rc_SettingsConfig_generateEmeralds = 1;
    rc_SettingsConfig_generateMineshafts = 1;
    rc_SettingsConfig_generateUndergroundLakes = 1;
    rc_SettingsConfig_generateUndergroundLavaLakes = 1;
    rc_SettingsConfig_generateVillages = 1;
};
function aw_DungeonReach() {
    let a = this; jl_Object.call(a);
    a.$originX = 0;
    a.$originZ = 0;
    a.$bits = null;
}
let aw_DungeonReach_spans = null,
aw_DungeonReach_active = null,
aw_DungeonReach_$callClinit = () => {
    aw_DungeonReach_$callClinit = $rt_eraseClinit(aw_DungeonReach);
    aw_DungeonReach__clinit_();
},
aw_DungeonReach_clear = () => {
    aw_DungeonReach_$callClinit();
    aw_DungeonReach_active = null;
},
aw_DungeonReach_recordIfActive = ($x, $y, $z, $horizontal, $vertical) => {
    let var$6;
    aw_DungeonReach_$callClinit();
    var$6 = aw_DungeonReach_active;
    if (var$6 === null)
        return 0;
    aw_DungeonReach_record(var$6, $x, $y, $z, $horizontal, $vertical);
    return 1;
},
aw_DungeonReach_record = ($this, $x, $y, $z, $horizontal, $vertical) => {
    let $radius, $side, $bx, $bz, var$10, $offset, var$12, var$13, var$14, var$15, var$16, var$17, $table, var$19, $low, $high, $word, $px, $pz, $span, var$26, var$27, var$28, $lower, $upper;
    $radius = jl_Math_ceil($horizontal) | 0;
    $side = (2 * $radius | 0) + 1 | 0;
    $bx = (jl_Math_floor($x) | 0) - $this.$originX | 0;
    $bz = (jl_Math_floor($z) | 0) - $this.$originZ | 0;
    var$10 = $bx + $radius | 0;
    if (var$10 >= 0) {
        $offset = $bx - $radius | 0;
        if ($offset < 16) {
            var$12 = $bz + $radius | 0;
            if (var$12 >= 0) {
                var$13 = $bz - $radius | 0;
                if (var$13 < 16) {
                    var$14 = jl_Math_ceil($vertical) | 0;
                    aw_DungeonReach_$callClinit();
                    var$15 = Long_or(Long_shl(Long_fromInt($radius), 32), Long_and(Long_fromInt(var$14), (4294967295n)));
                    var$16 = aw_DungeonReach_spans;
                    var$17 = jl_Long_valueOf(var$15);
                    $table = ju_HashMap_get(var$16, var$17);
                    if ($table === null) {
                        $table = $rt_createDoubleArray($rt_imul($side, $side));
                        var$19 = $table.data;
                        $low = 0;
                        $high = var$19.length;
                        if ($low > $high) {
                            var$16 = new jl_IllegalArgumentException;
                            jl_Exception__init_(var$16);
                            $rt_throw(var$16);
                        }
                        while ($low < $high) {
                            $word = $low + 1 | 0;
                            var$19[$low] = (-1.0);
                            $low = $word;
                        }
                        $high =  -$radius | 0;
                        $horizontal = $rt_imul($radius, $radius);
                        $vertical = var$14;
                        $low = $high;
                        while ($low <= $radius) {
                            var$14 = $high;
                            while (var$14 <= $radius) {
                                $x = jl_Math_max1(0.0, jl_Math_abs0($low) - 0.5);
                                $z = jl_Math_max1(0.0, jl_Math_abs0(var$14) - 0.5);
                                $x = 1.0 - ($x * $x + $z * $z) / $horizontal;
                                if ($x >= 0.0)
                                    var$19[($rt_imul($low + $radius | 0, $side) + var$14 | 0) + $radius | 0] = $vertical * jl_Math_sqrt($x);
                                var$14 = var$14 + 1 | 0;
                            }
                            $low = $low + 1 | 0;
                        }
                        var$16 = aw_DungeonReach_spans;
                        var$17 = jl_Long_valueOf(var$15);
                        ju_HashMap_put(var$16, var$17, $table);
                    }
                    $px = jl_Math_max0(0, $offset);
                    while ($px <= jl_Math_min(15, var$10)) {
                        $pz = jl_Math_max0(0, var$13);
                        while ($pz <= jl_Math_min(15, var$12)) {
                            a: {
                                $span = $table.data[(($rt_imul(($px - $bx | 0) + $radius | 0, $side) + $pz | 0) - $bz | 0) + $radius | 0];
                                if (!($span < 0.0)) {
                                    $low = jl_Math_max0(0, jl_Math_ceil($y - $span - 0.500001) | 0);
                                    $high = jl_Math_min(255, jl_Math_floor($y + $span + 0.500001) | 0);
                                    if ($low <= $high) {
                                        $offset = (($px * 16 | 0) + $pz | 0) * 8 | 0;
                                        var$14 = $low >> 5;
                                        var$26 = $high >> 5;
                                        var$27 = (-1) >>> (31 - ($high & 31) | 0) | 0;
                                        var$28 = (-1) << ($low & 31);
                                        $word = var$14;
                                        while (true) {
                                            $low = $rt_compare($word, var$26);
                                            if ($low > 0)
                                                break a;
                                            $lower = $word != var$14 ? (-1) : var$28;
                                            $upper = $low ? (-1) : var$27;
                                            var$19 = $this.$bits.data;
                                            $low = $offset + $word | 0;
                                            var$19[$low] = var$19[$low] | $lower & $upper;
                                            $word = $word + 1 | 0;
                                        }
                                    }
                                }
                            }
                            $pz = $pz + 1 | 0;
                        }
                        $px = $px + 1 | 0;
                    }
                    return;
                }
            }
        }
    }
},
aw_DungeonReach__clinit_ = () => {
    aw_DungeonReach_spans = ju_HashMap__init_();
},
rc_LandmarkDecorationsConfig = $rt_classWithoutFields(),
rc_LandmarkDecorationsConfig_twilightForestPortalChance = 0.0,
rc_LandmarkDecorationsConfig_twilightForestPortalUnlitChance = 0.0,
rc_LandmarkDecorationsConfig_twilightForestPortalMinimumSpawnDistance = 0,
rc_LandmarkDecorationsConfig_$callClinit = () => {
    rc_LandmarkDecorationsConfig_$callClinit = $rt_eraseClinit(rc_LandmarkDecorationsConfig);
    rc_LandmarkDecorationsConfig__clinit_();
},
rc_LandmarkDecorationsConfig__clinit_ = () => {
    rc_LandmarkDecorationsConfig_twilightForestPortalChance = 0.25;
    rc_LandmarkDecorationsConfig_twilightForestPortalUnlitChance = 0.5;
    rc_LandmarkDecorationsConfig_twilightForestPortalMinimumSpawnDistance = 3500;
},
ju_TemplateCollections$AbstractImmutableSet = $rt_classWithoutFields(ju_AbstractSet),
ju_Collections$1 = $rt_classWithoutFields(ju_TemplateCollections$AbstractImmutableSet),
ju_TemplateCollections$AbstractImmutableMap = $rt_classWithoutFields(ju_AbstractMap),
ju_Collections$2 = $rt_classWithoutFields(ju_TemplateCollections$AbstractImmutableMap),
ju_TemplateCollections$AbstractImmutableList = $rt_classWithoutFields(ju_AbstractList),
ju_Collections$3 = $rt_classWithoutFields(ju_TemplateCollections$AbstractImmutableList),
ju_Iterator = $rt_classWithoutFields(0),
ju_Collections$4 = $rt_classWithoutFields(),
ju_ListIterator = $rt_classWithoutFields(0),
ju_Collections$5 = $rt_classWithoutFields(),
ju_Collections$_clinit_$lambda$_59_0 = $rt_classWithoutFields();
function rw_ChunkManagerRealistic$1() {
    jl_ThreadLocal.call(this);
    this.$this$011 = null;
}
let rw_ChunkManagerRealistic$1_initialValue = $this => {
    return $rt_createDoubleArray(5);
};
function rw_ChunkManagerRealistic$2() {
    jl_ThreadLocal.call(this);
    this.$this$08 = null;
}
let rw_ChunkManagerRealistic$2_initialValue = $this => {
    return $rt_createDoubleArray(4);
};
function rw_ChunkManagerRealistic$3() {
    jl_ThreadLocal.call(this);
    this.$this$04 = null;
}
let rw_ChunkManagerRealistic$3_initialValue = $this => {
    return $rt_createDoubleArray(2);
};
function gtmh_TLongByteHashMap() {
    jl_Object.call(this);
    this.$map0 = null;
}
let gtmh_TLongByteHashMap__init_0 = $this => {
    $this.$map0 = ju_HashMap__init_();
},
gtmh_TLongByteHashMap__init_ = () => {
    let var_0 = new gtmh_TLongByteHashMap();
    gtmh_TLongByteHashMap__init_0(var_0);
    return var_0;
},
gtmh_TLongByteHashMap_get = ($this, $key) => {
    let var$2, var$3, var$4;
    var$2 = $this.$map0;
    var$3 = jl_Long_valueOf($key);
    var$4 = jl_Byte_valueOf(0);
    return (ju_Map_getOrDefault(var$2, var$3, var$4)).$value2;
},
gtmh_TLongByteHashMap_put = ($this, $key, $value) => {
    let $previous;
    $previous = ju_HashMap_put($this.$map0, jl_Long_valueOf($key), jl_Byte_valueOf($value));
    return $previous === null ? 0 : $previous.$value2;
},
gtmh_TLongByteHashMap_containsKey = ($this, $key) => {
    return ju_HashMap_containsKey($this.$map0, jl_Long_valueOf($key));
},
gtmh_TLongByteHashMap_size = $this => {
    return $this.$map0.$elementCount;
},
gtmh_TLongByteHashMap_clear = $this => {
    ju_HashMap_clear($this.$map0);
};
function gtmh_TLongFloatHashMap() {
    jl_Object.call(this);
    this.$map1 = null;
}
let jl_Error = $rt_classWithoutFields(jl_Throwable),
bac_BOPCBiomes = $rt_classWithoutFields(),
bac_BOPCBiomes_bambooForest = null,
bac_BOPCBiomes_bayou = null,
bac_BOPCBiomes_bog = null,
bac_BOPCBiomes_borealForest = null,
bac_BOPCBiomes_brushland = null,
bac_BOPCBiomes_canyon = null,
bac_BOPCBiomes_chaparral = null,
bac_BOPCBiomes_cherryBlossomGrove = null,
bac_BOPCBiomes_coniferousForest = null,
bac_BOPCBiomes_coralReef = null,
bac_BOPCBiomes_deadForest = null,
bac_BOPCBiomes_deadSwamp = null,
bac_BOPCBiomes_deciduousForest = null,
bac_BOPCBiomes_eucalyptusForest = null,
bac_BOPCBiomes_fen = null,
bac_BOPCBiomes_flowerField = null,
bac_BOPCBiomes_frostForest = null,
bac_BOPCBiomes_fungiForest = null,
bac_BOPCBiomes_garden = null,
bac_BOPCBiomes_grove = null,
bac_BOPCBiomes_heathland = null,
bac_BOPCBiomes_highland = null,
bac_BOPCBiomes_jadeCliffs = null,
bac_BOPCBiomes_kelpForest = null,
bac_BOPCBiomes_landOfLakesMarsh = null,
bac_BOPCBiomes_lavenderFields = null,
bac_BOPCBiomes_lushDesert = null,
bac_BOPCBiomes_lushSwamp = null,
bac_BOPCBiomes_mangrove = null,
bac_BOPCBiomes_mapleWoods = null,
bac_BOPCBiomes_marsh = null,
bac_BOPCBiomes_meadow = null,
bac_BOPCBiomes_mountain = null,
bac_BOPCBiomes_oasis = null,
bac_BOPCBiomes_ominousWoods = null,
bac_BOPCBiomes_outback = null,
bac_BOPCBiomes_phantasmagoricInferno = null,
bac_BOPCBiomes_prairie = null,
bac_BOPCBiomes_quagmire = null,
bac_BOPCBiomes_rainforest = null,
bac_BOPCBiomes_redwoodForest = null,
bac_BOPCBiomes_sacredSprings = null,
bac_BOPCBiomes_seasonalForest = null,
bac_BOPCBiomes_shield = null,
bac_BOPCBiomes_shrubland = null,
bac_BOPCBiomes_sludgepit = null,
bac_BOPCBiomes_snowyConiferousForest = null,
bac_BOPCBiomes_temperateRainforest = null;
let bac_BOPCBiomes_tropicalRainforest = null,
bac_BOPCBiomes_tropics = null,
bac_BOPCBiomes_tundra = null,
bac_BOPCBiomes_volcano = null,
bac_BOPCBiomes_wetland = null,
bac_BOPCBiomes_woodland = null,
bac_BOPCBiomes_$callClinit = () => {
    bac_BOPCBiomes_$callClinit = $rt_eraseClinit(bac_BOPCBiomes);
    bac_BOPCBiomes__clinit_();
},
bac_BOPCBiomes__clinit_ = () => {
    bac_BOPCBiomes_bambooForest = nmwb_BiomeGenBase__init_(43, $rt_s(192));
    bac_BOPCBiomes_bayou = nmwb_BiomeGenBase__init_(44, $rt_s(193));
    bac_BOPCBiomes_bog = nmwb_BiomeGenBase__init_(45, $rt_s(194));
    bac_BOPCBiomes_borealForest = nmwb_BiomeGenBase__init_(47, $rt_s(195));
    bac_BOPCBiomes_brushland = nmwb_BiomeGenBase__init_(48, $rt_s(196));
    bac_BOPCBiomes_canyon = nmwb_BiomeGenBase__init_(49, $rt_s(197));
    bac_BOPCBiomes_chaparral = nmwb_BiomeGenBase__init_(51, $rt_s(198));
    bac_BOPCBiomes_cherryBlossomGrove = nmwb_BiomeGenBase__init_(52, $rt_s(199));
    bac_BOPCBiomes_coniferousForest = nmwb_BiomeGenBase__init_(53, $rt_s(200));
    bac_BOPCBiomes_coralReef = nmwb_BiomeGenBase__init_(54, $rt_s(201));
    bac_BOPCBiomes_deadForest = nmwb_BiomeGenBase__init_(57, $rt_s(202));
    bac_BOPCBiomes_deadSwamp = nmwb_BiomeGenBase__init_(58, $rt_s(203));
    bac_BOPCBiomes_deciduousForest = nmwb_BiomeGenBase__init_(59, $rt_s(204));
    bac_BOPCBiomes_eucalyptusForest = nmwb_BiomeGenBase__init_(61, $rt_s(205));
    bac_BOPCBiomes_fen = nmwb_BiomeGenBase__init_(62, $rt_s(206));
    bac_BOPCBiomes_flowerField = nmwb_BiomeGenBase__init_(63, $rt_s(189));
    bac_BOPCBiomes_frostForest = nmwb_BiomeGenBase__init_(64, $rt_s(207));
    bac_BOPCBiomes_fungiForest = nmwb_BiomeGenBase__init_(65, $rt_s(208));
    bac_BOPCBiomes_garden = nmwb_BiomeGenBase__init_(66, $rt_s(209));
    bac_BOPCBiomes_grove = nmwb_BiomeGenBase__init_(69, $rt_s(210));
    bac_BOPCBiomes_heathland = nmwb_BiomeGenBase__init_(70, $rt_s(211));
    bac_BOPCBiomes_highland = nmwb_BiomeGenBase__init_(71, $rt_s(212));
    bac_BOPCBiomes_jadeCliffs = nmwb_BiomeGenBase__init_(72, $rt_s(191));
    bac_BOPCBiomes_kelpForest = nmwb_BiomeGenBase__init_(73, $rt_s(213));
    bac_BOPCBiomes_landOfLakesMarsh = nmwb_BiomeGenBase__init_(75, $rt_s(214));
    bac_BOPCBiomes_lavenderFields = nmwb_BiomeGenBase__init_(76, $rt_s(215));
    bac_BOPCBiomes_lushDesert = nmwb_BiomeGenBase__init_(77, $rt_s(216));
    bac_BOPCBiomes_lushSwamp = nmwb_BiomeGenBase__init_(79, $rt_s(217));
    bac_BOPCBiomes_mangrove = nmwb_BiomeGenBase__init_(80, $rt_s(218));
    bac_BOPCBiomes_mapleWoods = nmwb_BiomeGenBase__init_(81, $rt_s(219));
    bac_BOPCBiomes_marsh = nmwb_BiomeGenBase__init_(82, $rt_s(220));
    bac_BOPCBiomes_meadow = nmwb_BiomeGenBase__init_(84, $rt_s(221));
    bac_BOPCBiomes_mountain = nmwb_BiomeGenBase__init_(86, $rt_s(222));
    bac_BOPCBiomes_oasis = nmwb_BiomeGenBase__init_(323, $rt_s(126));
    bac_BOPCBiomes_ominousWoods = nmwb_BiomeGenBase__init_(89, $rt_s(223));
    bac_BOPCBiomes_outback = nmwb_BiomeGenBase__init_(92, $rt_s(224));
    bac_BOPCBiomes_phantasmagoricInferno = nmwb_BiomeGenBase__init_(137, $rt_s(225));
    bac_BOPCBiomes_prairie = nmwb_BiomeGenBase__init_(95, $rt_s(226));
    bac_BOPCBiomes_quagmire = nmwb_BiomeGenBase__init_(96, $rt_s(227));
    bac_BOPCBiomes_rainforest = nmwb_BiomeGenBase__init_(97, $rt_s(228));
    bac_BOPCBiomes_redwoodForest = nmwb_BiomeGenBase__init_(98, $rt_s(229));
    bac_BOPCBiomes_sacredSprings = nmwb_BiomeGenBase__init_(99, $rt_s(230));
    bac_BOPCBiomes_seasonalForest = nmwb_BiomeGenBase__init_(102, $rt_s(231));
    bac_BOPCBiomes_shield = nmwb_BiomeGenBase__init_(103, $rt_s(232));
    bac_BOPCBiomes_shrubland = nmwb_BiomeGenBase__init_(104, $rt_s(233));
    bac_BOPCBiomes_sludgepit = nmwb_BiomeGenBase__init_(106, $rt_s(234));
    bac_BOPCBiomes_snowyConiferousForest = nmwb_BiomeGenBase__init_(107, $rt_s(235));
    bac_BOPCBiomes_temperateRainforest = nmwb_BiomeGenBase__init_(111, $rt_s(236));
    bac_BOPCBiomes_tropicalRainforest = nmwb_BiomeGenBase__init_(113, $rt_s(237));
    bac_BOPCBiomes_tropics = nmwb_BiomeGenBase__init_(114, $rt_s(238));
    bac_BOPCBiomes_tundra = nmwb_BiomeGenBase__init_(115, $rt_s(239));
    bac_BOPCBiomes_volcano = nmwb_BiomeGenBase__init_(118, $rt_s(240));
    bac_BOPCBiomes_wetland = nmwb_BiomeGenBase__init_(120, $rt_s(241));
    bac_BOPCBiomes_woodland = nmwb_BiomeGenBase__init_(121, $rt_s(242));
},
bac_BOPCBlocks = $rt_classWithoutFields(),
bac_BOPCBlocks_ash = null,
bac_BOPCBlocks_ashStone = null,
bac_BOPCBlocks_bopGrass = null,
bac_BOPCBlocks_$callClinit = () => {
    bac_BOPCBlocks_$callClinit = $rt_eraseClinit(bac_BOPCBlocks);
    bac_BOPCBlocks__clinit_();
},
bac_BOPCBlocks__clinit_ = () => {
    bac_BOPCBlocks_ash = nmb_Block_named($rt_s(158));
    bac_BOPCBlocks_ashStone = nmb_Block_named($rt_s(155));
    bac_BOPCBlocks_bopGrass = nmb_Block_named($rt_s(153));
},
rbro_RealisticBiomeBOPOcean = $rt_classWithoutFields(rbro_RealisticBiomeOcean),
rbro_RealisticBiomeBOPOcean__init_0 = ($this, $biome, $variantName) => {
    rbro_RealisticBiomeOcean__init_0($this, $biome, 1, 1, $variantName);
},
rbro_RealisticBiomeBOPOcean__init_ = (var_0, var_1) => {
    let var_2 = new rbro_RealisticBiomeBOPOcean();
    rbro_RealisticBiomeBOPOcean__init_0(var_2, var_0, var_1);
    return var_2;
};
function rt_TerrainSwampMountain() {
    let a = this; rt_TerrainBase.call(a);
    a.$heigth = 0.0;
    a.$width1 = 0.0;
}
let rt_TerrainSwampMountain__init_0 = ($this, $mountainHeight, $mountainWidth) => {
    $this.$heigth = $mountainHeight;
    $this.$width1 = $mountainWidth;
},
rt_TerrainSwampMountain__init_ = (var_0, var_1) => {
    let var_2 = new rt_TerrainSwampMountain();
    rt_TerrainSwampMountain__init_0(var_2, var_0, var_1);
    return var_2;
},
rt_TerrainSwampMountain_generateNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    let var$8, var$9, var$10, $h, $d, $d2;
    var$8 = $x;
    $border = Math.fround(Math.fround(var$8) / $this.$width1);
    var$9 = $y;
    $ocean = Math.fround(Math.fround(var$9) / $this.$width1);
    var$10 = $perlin;
    $h = Math.fround(Math.fround(ru_PerlinNoise_noise2(var$10, $border, $ocean) * $this.$heigth) * $river);
    $border = Math.fround($h * Math.fround($h / 32.0));
    if ($border > 150.0)
        $border = 150.0;
    if ($border < 14.0)
        $border = Math.fround($border + Math.fround(Math.fround(ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround(var$8) / 25.0), Math.fround(Math.fround(var$9) / 25.0)) * Math.fround(14.0 - $border)) * 0.800000011920929));
    if ($border < 6.0)
        $border = Math.fround(Math.fround(Math.fround(6.0 - Math.fround(Math.fround(6.0 - $border) * 0.07000000029802322)) + ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround(var$8) / 20.0), Math.fround(Math.fround(var$9) / 20.0))) + ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround(var$8) / 5.0), Math.fround(Math.fround(var$9) / 5.0)));
    if ($border > 10.0) {
        $ocean = $border - 10.0;
        $d = Math.fround(Math.fround($ocean) / 2.0) > 8.0 ? 8.0 : Math.fround(Math.fround($ocean) / 2.0);
        $border = Math.fround(Math.fround($border + Math.fround(ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround(var$8) / 35.0), Math.fround(Math.fround(var$9) / 35.0)) * $d)) + Math.fround(Math.fround(ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround(var$8) / 60.0), Math.fround(Math.fround(var$9) / 60.0)) * $d) * 0.5));
        if ($border > 35.0) {
            $river = $border - 35.0;
            $d2 = Math.fround(Math.fround($river) / 1.5) > 30.0 ? 30.0 : Math.fround(Math.fround($river) / 1.5);
            $border = Math.fround($border + Math.fround(ru_CellNoise_noise($cell, $x / 25.0, $y / 25.0, 1.0) * $d2));
        }
    }
    if ($border > 2.0) {
        $ocean = $border - 2.0;
        $d = Math.fround(Math.fround($ocean) / 2.0) > 4.0 ? 4.0 : Math.fround(Math.fround($ocean) / 2.0);
        $ocean = Math.fround($border + Math.fround(ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround(var$8) / 28.0), Math.fround(Math.fround(var$9) / 28.0)) * $d));
        $river = ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround(var$8) / 18.0), Math.fround(Math.fround(var$9) / 18.0));
        $d = $d / 2.0;
        $border = Math.fround(Math.fround($ocean + Math.fround($river * Math.fround($d))) + Math.fround(ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround(var$8) / 8.0), Math.fround(Math.fround(var$9) / 8.0)) * Math.fround($d)));
    }
    return Math.fround($border + 56.0);
},
rt_TerrainSwampRiver = $rt_classWithoutFields(rt_TerrainBase),
rt_TerrainSwampRiver__init_0 = $this => {
    return;
},
rt_TerrainSwampRiver__init_ = () => {
    let var_0 = new rt_TerrainSwampRiver();
    rt_TerrainSwampRiver__init_0(var_0);
    return var_0;
},
rt_TerrainSwampRiver_generateNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    let $h, var$9;
    $border = $x;
    $h = Math.fround(Math.fround($border) / 180.0);
    var$9 = $y;
    $ocean = Math.fround(Math.fround(var$9) / 180.0);
    $cell = $perlin;
    $h = Math.fround(Math.fround(ru_PerlinNoise_noise2($cell, $h, $ocean) * 40.0) * $river);
    $river = Math.fround($h * Math.fround($h / 35.0));
    if ($river < 1.0)
        $river = 1.0;
    if ($river < 4.0)
        $river = Math.fround($river + Math.fround(Math.fround(ru_PerlinNoise_noise2($cell, Math.fround(Math.fround($border) / 50.0), Math.fround(Math.fround(var$9) / 50.0)) + ru_PerlinNoise_noise2($cell, Math.fround(Math.fround($border) / 15.0), Math.fround(Math.fround(var$9) / 15.0))) * Math.fround(4.0 - $river)));
    return Math.fround(60.0 + $river);
};
function rt_TerrainGrasslandHills() {
    let a = this; rt_TerrainBase.call(a);
    a.$hHeight = 0.0;
    a.$hWidth = 0.0;
    a.$vHeight = 0.0;
    a.$vWidth = 0.0;
    a.$lHeight = 0.0;
    a.$lWidth = 0.0;
    a.$bHeight = 0.0;
}
let rt_TerrainGrasslandHills__init_0 = ($this, $hillHeight, $hillWidth, $varHeight, $varWidth, $lakeHeight, $lakeWidth, $baseHeight) => {
    $this.$hHeight = $hillHeight;
    $this.$hWidth = $hillWidth;
    $this.$vHeight = $varHeight;
    $this.$vWidth = $varWidth;
    $this.$lHeight = $lakeHeight;
    $this.$lWidth = $lakeWidth;
    $this.$bHeight = $baseHeight;
},
rt_TerrainGrasslandHills__init_ = (var_0, var_1, var_2, var_3, var_4, var_5, var_6) => {
    let var_7 = new rt_TerrainGrasslandHills();
    rt_TerrainGrasslandHills__init_0(var_7, var_0, var_1, var_2, var_3, var_4, var_5, var_6);
    return var_7;
},
rt_TerrainGrasslandHills_generateNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    let var$8, $sm, var$10, $h, $m, $cm, $l;
    $border = $x;
    $ocean = Math.fround(Math.fround($border) / $this.$vWidth);
    var$8 = $y;
    $sm = Math.fround(Math.fround(var$8) / $this.$vWidth);
    var$10 = $perlin;
    $h = Math.fround(Math.fround(Math.fround(ru_PerlinNoise_noise2(var$10, $ocean, $sm) * $this.$vHeight) * $river) + Math.fround(ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround($border) / 20.0), Math.fround(Math.fround(var$8) / 20.0)) * 2.0));
    $m = Math.fround(Math.fround(ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround($border) / $this.$hWidth), Math.fround(Math.fround(var$8) / $this.$hWidth)) * $this.$hHeight) * $river);
    $river = Math.fround($m * Math.fround($m / 40.0));
    $sm = Math.fround(ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround($border) / 30.0), Math.fround(Math.fround(var$8) / 30.0)) * 8.0);
    $m = $river / 20.0;
    $ocean = Math.fround($m) > 3.75 ? 3.75 : Math.fround($m);
    $ocean = Math.fround($river + Math.fround($sm * $ocean));
    $cm = Math.fround(ru_CellNoise_noise($cell, $x / 25.0, $y / 25.0, 1.0) * 12.0);
    $sm = $ocean / 20.0;
    $river = Math.fround($sm) > 3.75 ? 3.75 : Math.fround($sm);
    $river = Math.fround($ocean + Math.fround($cm * $river));
    $l = Math.fround(ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround($border) / $this.$lWidth), Math.fround(Math.fround(var$8) / $this.$lWidth)) * $this.$lHeight);
    $sm = Math.fround($l * Math.fround($l / 25.0));
    if ($sm < 8.0)
        $sm = 8.0;
    $border = Math.fround(Math.fround($h + Math.fround(ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround($border) / 12.0), Math.fround(Math.fround(var$8) / 12.0)) * 3.0)) + Math.fround(ru_PerlinNoise_noise2(var$10, Math.fround(Math.fround($border) / 5.0), Math.fround(Math.fround(var$8) / 5.0)) * 1.5));
    return Math.fround(Math.fround(Math.fround($this.$bHeight + $border) + $river) - $sm);
},
rse_EditBase = $rt_classWithoutFields(),
rse_EditRiverOasis = $rt_classWithoutFields(rse_EditBase),
rse_EditRiverOasis__init_0 = $this => {
    return;
},
rse_EditRiverOasis__init_ = () => {
    let var_0 = new rse_EditRiverOasis();
    rse_EditRiverOasis__init_0(var_0);
    return var_0;
};
function rbrs_RealisticBiomeFungiCanyonIsland() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$fungiForest = null;
    a.$marsh = null;
    a.$terrain32 = null;
    a.$surface38 = null;
}
let rbrs_RealisticBiomeFungiCanyonIsland__init_0 = ($this, $fungiForest, $marsh) => {
    let var$3;
    var$3 = ra_RWGBiomes_baseJungleMesa;
    rbr_RealisticBiomeBase_$callClinit();
    rbr_RealisticBiomeBase__init_($this, 0, var$3, rbr_RealisticBiomeBase_coastDunes, ra_RWGBiomes_baseRiverWet);
    $this.$terrain32 = rt_TerrainCanyon__init_(1, 35.0, 160.0, 60.0, 40.0, 61.0);
    $this.$fungiForest = $fungiForest;
    $this.$marsh = $marsh;
    $this.$surface38 = rs_SurfaceMountainStone__init_1($fungiForest.$topBlock, $fungiForest.$fillerBlock, 0, null, 0.949999988079071);
},
rbrs_RealisticBiomeFungiCanyonIsland__init_ = (var_0, var_1) => {
    let var_2 = new rbrs_RealisticBiomeFungiCanyonIsland();
    rbrs_RealisticBiomeFungiCanyonIsland__init_0(var_2, var_0, var_1);
    return var_2;
},
rbrs_RealisticBiomeFungiCanyonIsland_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return rt_TerrainCanyon_generateNoise($this.$terrain32, $perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbrs_RealisticBiomeFungiCanyonIsland_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    rs_SurfaceMountainStone_paintTerrain($this.$surface38, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
    rbrs_RealisticBiomeFungiCanyonIsland_paintShallowPools($this, $blocks, $metadata, $i, $j, $x, $y, $perlin, $noise);
},
rbrs_RealisticBiomeFungiCanyonIsland_paintShallowPools = ($this, $blocks, $metadata, $blockX, $blockZ, $localX, $localZ, $perlin, $heightNoise) => {
    let var$9, var$10, var$11, $poolNoise, $column, $height, $index, var$16;
    if (ru_CliffCalculator_calc($localX, $localZ, $heightNoise) > 0.44999998807907104)
        return;
    var$9 = $blockX;
    var$10 = Math.fround(Math.fround(var$9) / 32.0);
    var$11 = $blockZ;
    $poolNoise = Math.fround(Math.fround(var$11) / 32.0);
    $perlin = $perlin;
    $poolNoise = Math.fround(ru_PerlinNoise_noise2($perlin, var$10, $poolNoise) + Math.fround(ru_PerlinNoise_noise2($perlin, Math.fround(Math.fround(var$9) / 9.0), Math.fround(Math.fround(var$11) / 9.0)) * 0.25));
    if ($poolNoise < 0.5)
        return;
    $column = (($localZ * 16 | 0) + $localX | 0) * 256 | 0;
    $height = 255;
    while ($height > 1) {
        $heightNoise = $blocks.data;
        $index = $column + $height | 0;
        $perlin = $heightNoise[$index];
        nmi_Blocks_$callClinit();
        if ($perlin === nmi_Blocks_air) {
            $blockX = $index - 1 | 0;
            $perlin = $heightNoise[$blockX];
            var$16 = $this.$fungiForest;
            if ($perlin === var$16.$topBlock) {
                $blocks = $metadata.data;
                $perlin = nmi_Blocks_water;
                $heightNoise[$blockX] = $perlin;
                $blocks[$blockX] = 0;
                if ($poolNoise > 0.8199999928474426) {
                    $blockX = $index - 2 | 0;
                    if ($heightNoise[$blockX] === var$16.$fillerBlock) {
                        $heightNoise[$blockX] = $perlin;
                        $blocks[$blockX] = 0;
                    }
                }
                return;
            }
        }
        $height = $height + (-1) | 0;
    }
},
rt_TerrainSmallSupport = $rt_classWithoutFields(rt_TerrainBase),
rt_TerrainSmallSupport_generateNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    let $h, var$9;
    $border = $x;
    $h = Math.fround(Math.fround($border) / 100.0);
    var$9 = $y;
    $ocean = Math.fround(Math.fround(var$9) / 100.0);
    $cell = $perlin;
    var$9 = Math.fround(Math.fround(Math.fround(Math.fround(ru_PerlinNoise_noise2($cell, $h, $ocean) * 8.0) + Math.fround(ru_PerlinNoise_noise2($cell, Math.fround(Math.fround($border) / 30.0), Math.fround(Math.fround(var$9) / 30.0)) * 4.0)) + Math.fround(ru_PerlinNoise_noise2($cell, Math.fround(Math.fround($border) / 15.0), Math.fround(Math.fround(var$9) / 15.0)) * 2.0)) + ru_PerlinNoise_noise2($cell, Math.fround(Math.fround($border) / 7.0), Math.fround(Math.fround(var$9) / 7.0)));
    return Math.fround(Math.fround(70.0 + Math.fround(20.0 * $river)) + var$9);
};
function rbrl_RealisticBiomeMountainChain() {
    let a = this; rbr_RealisticBiomeBase.call(a);
    a.$backingBiome = null;
    a.$terrain10 = null;
    a.$surface13 = null;
}
let rbrl_RealisticBiomeMountainChain_VARIANTS = null,
rbrl_RealisticBiomeMountainChain_$callClinit = () => {
    rbrl_RealisticBiomeMountainChain_$callClinit = $rt_eraseClinit(rbrl_RealisticBiomeMountainChain);
    rbrl_RealisticBiomeMountainChain__clinit_();
},
rbrl_RealisticBiomeMountainChain_rNoise = ($this, $perlin, $cell, $x, $y, $ocean, $border, $river) => {
    return rt_TerrainHilly_generateNoise($this.$terrain10, $perlin, $cell, $x, $y, $ocean, $border, $river);
},
rbrl_RealisticBiomeMountainChain_rReplace = ($this, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base) => {
    $base.data[($x * 16 | 0) + $y | 0] = $this.$backingBiome.$baseBiome;
    rs_SurfaceMountainStoneMix1_paintTerrain($this.$surface13, $blocks, $metadata, $i, $j, $x, $y, $depth, $world, $rand, $perlin, $cell, $noise, $river, $base);
},
rbrl_RealisticBiomeMountainChain__clinit_ = () => {
    rbrl_RealisticBiomeMountainChain_VARIANTS = $rt_createArray(rbrl_RealisticBiomeMountainChain, 256);
},
nmbm_Material = $rt_classWithoutFields(),
nmbm_Material_water = null,
nmbm_Material_lava = null,
nmbm_Material_air = null,
nmbm_Material_rock = null,
nmbm_Material_snowLayer = null,
nmbm_Material_$callClinit = () => {
    nmbm_Material_$callClinit = $rt_eraseClinit(nmbm_Material);
    nmbm_Material__clinit_();
},
nmbm_Material__init_0 = $this => {
    nmbm_Material_$callClinit();
},
nmbm_Material__init_ = () => {
    let var_0 = new nmbm_Material();
    nmbm_Material__init_0(var_0);
    return var_0;
},
nmbm_Material__clinit_ = () => {
    nmbm_Material_water = nmbm_Material__init_();
    nmbm_Material_lava = nmbm_Material__init_();
    nmbm_Material_air = nmbm_Material__init_();
    nmbm_Material_rock = nmbm_Material__init_();
    nmbm_Material_snowLayer = nmbm_Material__init_();
},
rs_SurfaceVolcanoAsh = $rt_classWithoutFields(rs_SurfaceBase),
nmb_BlockFalling = $rt_classWithoutFields(nmb_Block),
rc_MigrationConfig = $rt_classWithoutFields(),
rc_MigrationConfig_biomeOffsetX = 0,
rc_MigrationConfig_biomeOffsetZ = 0,
rc_MigrationConfig_landmassOffsetX = 0,
rc_MigrationConfig_landmassOffsetZ = 0,
rc_MigrationConfig_$callClinit = () => {
    rc_MigrationConfig_$callClinit = $rt_eraseClinit(rc_MigrationConfig);
    rc_MigrationConfig__clinit_();
},
rc_MigrationConfig__clinit_ = () => {
    rc_MigrationConfig_biomeOffsetX = 0;
    rc_MigrationConfig_biomeOffsetZ = 0;
    rc_MigrationConfig_landmassOffsetX = 0;
    rc_MigrationConfig_landmassOffsetZ = 0;
};
function ju_AbstractList$1() {
    let a = this; jl_Object.call(a);
    a.$index = 0;
    a.$modCount4 = 0;
    a.$size2 = 0;
    a.$removeIndex = 0;
    a.$this$00 = null;
}
let ju_AbstractList$1_hasNext = $this => {
    return $this.$index >= $this.$size2 ? 0 : 1;
},
ju_AbstractList$1_next = $this => {
    let var$1, var$2, var$3;
    var$1 = $this.$modCount4;
    var$2 = $this.$this$00;
    if (var$1 != var$2.$modCount0) {
        var$2 = new ju_ConcurrentModificationException;
        jl_Exception__init_(var$2);
        $rt_throw(var$2);
    }
    var$3 = $this.$index;
    $this.$removeIndex = var$3;
    $this.$index = var$3 + 1 | 0;
    return var$2.$get5(var$3);
},
ju_Map$Entry = $rt_classWithoutFields(0);
function ju_MapEntry() {
    let a = this; jl_Object.call(a);
    a.$key0 = null;
    a.$value = null;
}
let ju_MapEntry_equals = ($this, $object) => {
    let $entry;
    if ($this === $object)
        return 1;
    if (!$rt_isInstance($object, ju_Map$Entry))
        return 0;
    $entry = $object;
    return ju_Objects_equals($this.$key0, $entry.$getKey()) && ju_Objects_equals($this.$value, $entry.$getValue()) ? 1 : 0;
},
ju_MapEntry_getKey = $this => {
    return $this.$key0;
},
ju_MapEntry_getValue = $this => {
    return $this.$value;
};
function ju_HashMap$HashEntry() {
    let a = this; ju_MapEntry.call(a);
    a.$origKeyHash = 0;
    a.$next1 = null;
}
let ju_HashMap$HashEntry__init_ = ($this, $theKey, $hash) => {
    let var$3;
    var$3 = null;
    $this.$key0 = $theKey;
    $this.$value = var$3;
    $this.$origKeyHash = $hash;
},
ju_HashMap$HashEntry__init_0 = (var_0, var_1) => {
    let var_2 = new ju_HashMap$HashEntry();
    ju_HashMap$HashEntry__init_(var_2, var_0, var_1);
    return var_2;
};
function ju_LinkedHashMap$LinkedHashMapEntry() {
    let a = this; ju_HashMap$HashEntry.call(a);
    a.$chainForward = null;
    a.$chainBackward = null;
}
let otci_RandomUtils = $rt_classWithoutFields(),
jl_StringIndexOutOfBoundsException = $rt_classWithoutFields(jl_IndexOutOfBoundsException);
function ru_PoissonPointNoise$Candidate() {
    let a = this; jl_Object.call(a);
    a.$cellX = 0;
    a.$cellZ = 0;
    a.$round1 = 0;
    a.$x = 0.0;
    a.$z = 0.0;
    a.$priority0 = Long_ZERO;
    a.$accepted = 0;
}
let rw_ChunkGeneratorRealistic$RiverCarver = $rt_classWithoutFields(0);
function rw_ChunkGeneratorRealistic$carveMountainChainRivers$lambda$_21_0() {
    let a = this; jl_Object.call(a);
    a.$_02 = null;
    a.$_11 = null;
}
let rw_ChunkGeneratorRealistic$carveMountainChainRivers$lambda$_21_0_carve = (var$0, var$1, var$2, var$3) => {
    rw_ChunkGeneratorRealistic_setRiverCaveBlock(var$0.$_02, var$0.$_11, var$1, var$2, var$3);
},
nmw_ChunkCoordIntPair = $rt_classWithoutFields();
function rw_ChunkGeneratorRealistic$hasOpenJunctionWater$lambda$_8_0() {
    let a = this; jl_Object.call(a);
    a.$_00 = 0;
    a.$_1 = 0;
    a.$_2 = null;
}
let rw_ChunkGeneratorRealistic$hasOpenJunctionWater$lambda$_8_0_carve = (var$0, var$1, var$2, var$3) => {
    let var$4, var$5, var$6;
    var$4 = var$0.$_00;
    var$5 = var$0.$_1;
    var$6 = var$0.$_2;
    if (var$1 == var$4 && var$2 == var$5)
        var$6.data[var$3] = 1;
},
jl_Double = $rt_classWithoutFields(jl_Number),
jl_Double_TYPE = null,
jl_Double_$callClinit = () => {
    jl_Double_$callClinit = $rt_eraseClinit(jl_Double);
    jl_Double__clinit_();
},
jl_Double__clinit_ = () => {
    jl_Double_TYPE = $rt_cls($rt_doublecls);
};
function ru_ContinentLandmarkNoise$Candidate() {
    let a = this; jl_Object.call(a);
    a.$x1 = 0.0;
    a.$z1 = 0.0;
    a.$cellX1 = 0;
    a.$cellZ1 = 0;
    a.$round3 = 0;
}
function ru_IslandPointNoise$IslandCandidate() {
    let a = this; jl_Object.call(a);
    a.$cellX0 = 0;
    a.$cellZ0 = 0;
    a.$round2 = 0;
    a.$x0 = 0.0;
    a.$z0 = 0.0;
    a.$width = 0.0;
    a.$priority = Long_ZERO;
    a.$hole = 0;
    a.$identified = 0;
}
function ru_PoissonPointNoise$Cell() {
    jl_Object.call(this);
    this.$candidates0 = null;
}
let jl_Runnable = $rt_classWithoutFields(0);
function jl_Thread() {
    let a = this; jl_Object.call(a);
    a.$id0 = Long_ZERO;
    a.$timeSliceStart = Long_ZERO;
    a.$finishedLock = null;
    a.$key1 = null;
    a.$name2 = null;
    a.$alive = 0;
    a.$target = null;
}
let jl_Thread_mainThread = null,
jl_Thread_currentThread0 = null,
jl_Thread_nextId = 0,
jl_Thread_activeCount = 0,
jl_Thread_defaultUncaughtExceptionHandler = null,
jl_Thread_$callClinit = () => {
    jl_Thread_$callClinit = $rt_eraseClinit(jl_Thread);
    jl_Thread__clinit_();
},
jl_Thread_setCurrentThread = $thread_0 => {
    jl_Thread_$callClinit();
    if (jl_Thread_currentThread0 !== $thread_0)
        jl_Thread_currentThread0 = $thread_0;
    jl_Thread_currentThread0.$timeSliceStart = jl_System_currentTimeMillis();
},
jl_Thread_currentThread = () => {
    jl_Thread_$callClinit();
    return jl_Thread_currentThread0;
},
jl_Thread__clinit_ = () => {
    let var$1, var$2, var$3;
    var$1 = new jl_Thread;
    jl_Thread_$callClinit();
    var$2 = null;
    var$1.$finishedLock = new jl_Object;
    var$1.$alive = 1;
    var$1.$name2 = $rt_s(243);
    var$1.$target = var$2;
    var$3 = jl_Thread_nextId;
    jl_Thread_nextId = var$3 + 1 | 0;
    var$1.$id0 = Long_fromInt(var$3);
    jl_Thread_mainThread = var$1;
    jl_Thread_currentThread0 = var$1;
    jl_Thread_nextId = 1;
    jl_Thread_activeCount = 1;
    jl_Thread_defaultUncaughtExceptionHandler = new jl_DefaultUncaughtExceptionHandler;
};
function jl_Object$Monitor() {
    let a = this; jl_Object.call(a);
    a.$enteringThreads = null;
    a.$notifyListeners = null;
    a.$owner = null;
    a.$count = 0;
}
let jl_IllegalMonitorStateException = $rt_classWithoutFields(jl_RuntimeException),
otp_PlatformRunnable = $rt_classWithoutFields(0);
function jl_Object$monitorExit$lambda$_8_1() {
    jl_Object.call(this);
    this.$_0 = null;
}
let jl_Thread$UncaughtExceptionHandler = $rt_classWithoutFields(0),
jl_DefaultUncaughtExceptionHandler = $rt_classWithoutFields(),
oti_AsyncCallback = $rt_classWithoutFields(0);
function otpp_AsyncCallbackWrapper() {
    jl_Object.call(this);
    this.$realAsyncCallback = null;
}
let otpp_AsyncCallbackWrapper_create = $realAsyncCallback => {
    let var$2;
    var$2 = new otpp_AsyncCallbackWrapper;
    var$2.$realAsyncCallback = $realAsyncCallback;
    return var$2;
},
otpp_AsyncCallbackWrapper_complete = ($this, $result) => {
    $this.$realAsyncCallback.$complete($result);
},
otpp_AsyncCallbackWrapper_error = ($this, $e) => {
    $this.$realAsyncCallback.$error($e);
};
function jl_Object$monitorEnterWait$lambda$_6_0() {
    let a = this; jl_Object.call(a);
    a.$_01 = null;
    a.$_10 = null;
    a.$_20 = 0;
    a.$_3 = null;
}
let ju_Queue = $rt_classWithoutFields(0),
ju_Deque = $rt_classWithoutFields(0);
function ju_ArrayDeque() {
    let a = this; ju_AbstractCollection.call(a);
    a.$version = 0;
    a.$array0 = null;
    a.$head0 = 0;
    a.$tail0 = 0;
}
let ju_ArrayDeque_isEmpty = $this => {
    return $this.$head0 != $this.$tail0 ? 0 : 1;
},
ju_ArrayDeque_modInc = ($i, $mod) => {
    $i = $i + 1 | 0;
    if ($i == $mod)
        $i = 0;
    return $i;
},
ru_CliffCalculator = $rt_classWithoutFields(),
ru_CliffCalculator_calc = ($x, $y, $noise) => {
    let $cliff, var$5, var$6;
    $cliff = 0.0;
    if ($x > 0) {
        var$5 = $noise.data;
        var$6 = ($y * 16 | 0) + $x | 0;
        $cliff = ru_CliffCalculator_test($cliff, jl_Math_abs(Math.fround(var$5[var$6] - var$5[var$6 - 1 | 0])));
    }
    if ($y > 0) {
        var$5 = $noise.data;
        $cliff = ru_CliffCalculator_test($cliff, jl_Math_abs(Math.fround(var$5[($y * 16 | 0) + $x | 0] - var$5[(($y - 1 | 0) * 16 | 0) + $x | 0])));
    }
    if ($x < 15) {
        var$5 = $noise.data;
        var$6 = ($y * 16 | 0) + $x | 0;
        $cliff = ru_CliffCalculator_test($cliff, jl_Math_abs(Math.fround(var$5[var$6] - var$5[var$6 + 1 | 0])));
    }
    if ($y < 15) {
        $noise = $noise.data;
        $cliff = ru_CliffCalculator_test($cliff, jl_Math_abs(Math.fround($noise[($y * 16 | 0) + $x | 0] - $noise[(($y + 1 | 0) * 16 | 0) + $x | 0])));
    }
    return $cliff;
},
ru_CliffCalculator_test = ($cliff, $value) => {
    if (!($value > $cliff))
        return $cliff;
    return $value;
},
ru_SnowheightCalculator = $rt_classWithoutFields(),
ru_SnowheightCalculator_calc = ($x, $y, $k, $blocks, $metadata, $noise) => {
    let $h, var$8;
    if ($k < 254) {
        $noise = $noise.data;
        $x = ($y * 16 | 0) + $x | 0;
        $h = (Math.fround(Math.fround($noise[$x] - Math.fround($noise[$x] | 0)) * 8.0) | 0) << 24 >> 24;
        if ($h <= 7) {
            $blocks = $blocks.data;
            $metadata = $metadata.data;
            $x = (($x * 256 | 0) + $k | 0) + 1 | 0;
            nmi_Blocks_$callClinit();
            $blocks[$x] = nmi_Blocks_snow_layer;
            $metadata[$x] = $h;
        } else {
            $blocks = $blocks.data;
            $metadata = $metadata.data;
            $x = ($x * 256 | 0) + $k | 0;
            $y = $x + 2 | 0;
            nmi_Blocks_$callClinit();
            var$8 = nmi_Blocks_snow_layer;
            $blocks[$y] = var$8;
            $x = $x + 1 | 0;
            $blocks[$x] = var$8;
            $metadata[$x] = 7;
        }
    }
};
function ju_LinkedHashMapKeySet() {
    let a = this; ju_AbstractSet.call(a);
    a.$base = null;
    a.$reversed = 0;
}
let ju_LinkedHashMapKeySet_size = $this => {
    return $this.$base.$elementCount;
},
ju_LinkedHashMapKeySet_iterator = $this => {
    let var$1, var$2, var$3;
    var$1 = new ju_LinkedHashMapIterator$KeyIterator;
    var$2 = $this.$base;
    var$3 = $this.$reversed;
    var$1.$base1 = var$2;
    var$1.$reversed0 = var$3;
    var$1.$expectedModCount0 = var$2.$modCount;
    var$1.$futureEntry0 = !var$3 ? var$2.$head : var$2.$tail;
    return var$1;
},
rm_MapVolcano = $rt_classWithoutFields(),
rm_MapVolcano_build = ($blocks, $metadata, $world, $mapRand, $baseX, $baseY, $chunkX, $chunkY, $perlin, $cell, $noise) => {
    let $x, var$13, var$14, $z, $i, $j, var$18, var$19, $distance, $height, var$22, $height_0, var$24, var$25, $obsidian, $y, $b;
    $x = 0;
    $chunkX = $chunkX * 16 | 0;
    $chunkY = $chunkY * 16 | 0;
    var$13 = $baseX * 16 | 0;
    var$14 = $baseY * 16 | 0;
    while ($x < 16) {
        $z = 0;
        while ($z < 16) {
            a: {
                $i = $chunkX + $x | 0;
                $j = $chunkY + $z | 0;
                var$18 = $i;
                var$19 = $j;
                var$18 = var$18 - var$13;
                var$18 = var$18 * var$18;
                var$19 = var$19 - var$14;
                $distance = Math.fround(jl_Math_sqrt(var$18 + var$19 * var$19));
                $height = Math.fround(140.0 + $distance);
                var$22 = $i;
                $height_0 = Math.fround(Math.fround(var$22) / 16.0);
                var$24 = $j;
                var$25 = Math.fround(Math.fround(var$24) / 16.0);
                $mapRand = $perlin;
                $obsidian = Math.fround($height + Math.fround(ru_PerlinNoise_noise2($mapRand, $height_0, var$25) * 15.0));
                if (!($distance < Math.fround(10.0 + Math.fround(ru_PerlinNoise_noise2($mapRand, Math.fround(Math.fround(var$22) / 3.0), Math.fround(Math.fround(var$24) / 3.0)) * 1.5)))) {
                    $metadata = $noise.data;
                    $height_0 = Math.fround(190.0 - Math.fround(Math.fround($distance + Math.fround(ru_PerlinNoise_noise2($mapRand, Math.fround(Math.fround(var$22) / 12.0), Math.fround(Math.fround(var$24) / 12.0)) * 5.0)) * 1.7000000476837158));
                    $baseX = ($x * 16 | 0) + $z | 0;
                    if ($height_0 > $metadata[$baseX])
                        $metadata[$baseX] = $height_0;
                    $y = 255;
                    while (true) {
                        if ($y <= (-1))
                            break a;
                        $distance = $y;
                        if (Math.fround($distance) <= $height_0) {
                            $metadata = $blocks.data;
                            $b = $metadata[rm_MapVolcano_cta($x, $y, $z)];
                            nmi_Blocks_$callClinit();
                            if ($b !== nmi_Blocks_air)
                                break a;
                            $metadata[rm_MapVolcano_cta($x, $y, $z)] = !(Math.fround($distance) > $obsidian) ? nmi_Blocks_stone : nmi_Blocks_obsidian;
                        }
                        $y = $y + (-1) | 0;
                    }
                }
                $height = Math.fround(ru_PerlinNoise_noise2($mapRand, Math.fround(Math.fround(var$22) / 5.0), Math.fround(Math.fround(var$24) / 5.0)) * 2.0);
                $y = 255;
                $height_0 = 156.0 + $height;
                var$24 = $obsidian + 1.0;
                while ($y > (-1)) {
                    if ($y > 165) {
                        $metadata = $blocks.data;
                        $world = $metadata[rm_MapVolcano_cta($x, $y, $z)];
                        nmi_Blocks_$callClinit();
                        if ($world !== nmi_Blocks_air)
                            $metadata[rm_MapVolcano_cta($x, $y, $z)] = nmi_Blocks_air;
                    } else {
                        var$25 = $y;
                        if (Math.fround(var$25) > $obsidian && Math.fround(var$25) < Math.fround($height_0)) {
                            $metadata = $blocks.data;
                            $baseX = rm_MapVolcano_cta($x, $y, $z);
                            nmi_Blocks_$callClinit();
                            $metadata[$baseX] = nmi_Blocks_obsidian;
                        } else if ($y < 166) {
                            $metadata = $blocks.data;
                            $baseX = rm_MapVolcano_cta($x, $y, $z);
                            nmi_Blocks_$callClinit();
                            $metadata[$baseX] = nmi_Blocks_lava;
                        } else if (Math.fround(var$25) < Math.fround(var$24)) {
                            $metadata = $blocks.data;
                            $mapRand = $metadata[rm_MapVolcano_cta($x, $y, $z)];
                            nmi_Blocks_$callClinit();
                            if ($mapRand !== nmi_Blocks_air)
                                break;
                            $metadata[rm_MapVolcano_cta($x, $y, $z)] = nmi_Blocks_stone;
                        }
                    }
                    $y = $y + (-1) | 0;
                }
            }
            $z = $z + 1 | 0;
        }
        $x = $x + 1 | 0;
    }
},
rm_MapVolcano_cta = ($x, $y, $z) => {
    return ((($x * 16 | 0) + $z | 0) * 256 | 0) + $y | 0;
},
jlr_Array = $rt_classWithoutFields(),
jlr_Array_newInstance = ($componentType, $length) => {
    if ($componentType === null) {
        $componentType = new jl_NullPointerException;
        jl_Exception__init_($componentType);
        $rt_throw($componentType);
    }
    if ($componentType === $rt_cls($rt_voidcls)) {
        $componentType = new jl_IllegalArgumentException;
        jl_Exception__init_($componentType);
        $rt_throw($componentType);
    }
    if ($length < 0) {
        $componentType = new jl_NegativeArraySizeException;
        jl_Exception__init_($componentType);
        $rt_throw($componentType);
    }
    return otrr_ClassInfo_newArrayInstance($componentType.$classInfo, $length);
},
ju_ConcurrentModificationException = $rt_classWithoutFields(jl_RuntimeException),
ru_TerrainMath = $rt_classWithoutFields();
function ju_AbstractMap$SimpleEntry() {
    let a = this; jl_Object.call(a);
    a.$key = null;
    a.$value3 = null;
}
let ju_AbstractMap$SimpleEntry_getValue = $this => {
    return $this.$value3;
},
ju_AbstractMap$SimpleEntry_setValue = ($this, $value) => {
    let $old;
    $old = $this.$value3;
    $this.$value3 = $value;
    return $old;
},
ju_AbstractMap$SimpleEntry_getKey = $this => {
    return $this.$key;
},
ju_AbstractMap$SimpleEntry_equals = ($this, $obj) => {
    let $entry;
    if ($this === $obj)
        return 1;
    if (!$rt_isInstance($obj, ju_Map$Entry))
        return 0;
    $entry = $obj;
    return ju_Objects_equals($this.$key, $entry.$getKey()) && ju_Objects_equals($this.$value3, $entry.$getValue()) ? 1 : 0;
};
function ju_TreeMap$TreeNode() {
    let a = this; ju_AbstractMap$SimpleEntry.call(a);
    a.$left = null;
    a.$right = null;
    a.$height0 = 0;
    a.$size1 = 0;
}
let ju_TreeMap$TreeNode_factor = $this => {
    let var$1, var$2;
    var$1 = $this.$right;
    var$2 = var$1 === null ? 0 : var$1.$height0;
    var$1 = $this.$left;
    return var$2 - (var$1 === null ? 0 : var$1.$height0) | 0;
},
ju_TreeMap$TreeNode_rotateRight = $this => {
    let $left;
    $left = $this.$left;
    $this.$left = $left.$right;
    $left.$right = $this;
    ju_TreeMap$TreeNode_fix($this);
    ju_TreeMap$TreeNode_fix($left);
    return $left;
},
ju_TreeMap$TreeNode_rotateLeft = $this => {
    let $right;
    $right = $this.$right;
    $this.$right = $right.$left;
    $right.$left = $this;
    ju_TreeMap$TreeNode_fix($this);
    ju_TreeMap$TreeNode_fix($right);
    return $right;
},
ju_TreeMap$TreeNode_fix = $this => {
    let var$1, var$2, var$3;
    var$1 = $this.$right;
    var$2 = var$1 === null ? 0 : var$1.$height0;
    var$1 = $this.$left;
    var$3 = var$1 === null ? 0 : var$1.$height0;
    $this.$height0 = jl_Math_max0(var$2, var$3) + 1 | 0;
    $this.$size1 = 1;
    var$1 = $this.$left;
    if (var$1 !== null)
        $this.$size1 = 1 + var$1.$size1 | 0;
    var$1 = $this.$right;
    if (var$1 !== null)
        $this.$size1 = $this.$size1 + var$1.$size1 | 0;
},
ju_TreeMap$TreeNode_forward = ($this, $reverse) => {
    return $reverse ? $this.$right : $this.$left;
},
ju_TreeMap$TreeNode_down = ($this, $reverse) => {
    return $reverse ? $this.$left : $this.$right;
};
function ju_WeakHashMap() {
    let a = this; ju_AbstractMap.call(a);
    a.$referenceQueue = null;
    a.$elementCount0 = 0;
    a.$elementData0 = null;
    a.$loadFactor = 0;
    a.$threshold0 = 0;
    a.$modCount1 = 0;
}
let ju_WeakHashMap_computeMaxSize = $this => {
    $this.$threshold0 = Long_lo(Long_div(Long_mul(Long_fromInt($this.$elementData0.data.length), Long_fromInt($this.$loadFactor)), Long_fromInt(10000)));
},
ju_WeakHashMap_poll = $this => {
    let var$1, var$2, var$3, var$4, var$5, var$6, var$7;
    while (true) {
        var$1 = jlr_ReferenceQueue_poll($this.$referenceQueue);
        if (var$1 === null)
            break;
        var$2 = null;
        var$3 = var$1.$hash1 & 2147483647;
        var$4 = $this.$elementData0.data;
        var$5 = var$3 % var$4.length | 0;
        var$6 = var$4[var$5];
        a: {
            while (true) {
                if (var$6 === null)
                    break a;
                if (var$1 === var$6)
                    break;
                var$7 = var$6.$next2;
                var$2 = var$6;
                var$6 = var$7;
            }
            $this.$modCount1 = $this.$modCount1 + 1 | 0;
            if (var$2 !== null)
                var$2.$next2 = var$6.$next2;
            else
                var$4[var$5] = var$6.$next2;
            $this.$elementCount0 = $this.$elementCount0 - 1 | 0;
        }
    }
},
jl_NegativeArraySizeException = $rt_classWithoutFields(jl_RuntimeException);
function jlr_ReferenceQueue() {
    let a = this; jl_Object.call(a);
    a.$firstCallback = null;
    a.$inner = null;
    a.$registry = null;
}
let jlr_ReferenceQueue__init_0 = var$0 => {
    var$0.$inner = [];
    {
        var$0.$registry = new FinalizationRegistry(ref => {
            if (!jlr_ReferenceQueue_reportNext(var$0, ref)) {
                var$0.$inner.push(ref);
            }
        });
    }
},
jlr_ReferenceQueue__init_ = () => {
    let var_0 = new jlr_ReferenceQueue();
    jlr_ReferenceQueue__init_0(var_0);
    return var_0;
},
jlr_ReferenceQueue_poll = var$0 => {
    var value = var$0.$inner.shift();
    return typeof value !== 'undefined' ? value : null;
},
jlr_ReferenceQueue_reportNext = (var$0, $ref) => {
    let $callback;
    $callback = var$0.$firstCallback;
    if ($callback === null)
        return 0;
    $callback.$complete0($ref);
    return 1;
},
jlr_Reference = $rt_classWithoutFields();
function jlr_WeakReference() {
    jlr_Reference.call(this);
    this.$value7 = null;
}
let jlr_WeakReference__init_ = (var$0, var$1, var$2) => {
    let supported = typeof WeakRef !== 'undefined';
    let value = supported && var$1 !== null ? new WeakRef(var$1) : var$1;
    var$0.$value7 = value;
    if (var$2 !== null && supported && var$1 !== null) {
        let registry = var$2.$registry;
        if (registry !== null) {
            registry.register(var$1, var$0);
        }
    }
},
jlr_WeakReference__init_0 = (var_0, var_1) => {
    let var_2 = new jlr_WeakReference();
    jlr_WeakReference__init_(var_2, var_0, var_1);
    return var_2;
},
jlr_WeakReference_get = var$0 => {
    let value = var$0.$value7;
    if (typeof WeakRef !== 'undefined') {
        if (value === null) {
            return null;
        }
        let result = value.deref();
        return typeof result !== 'undefined' ? result : null;
    }
    return value;
};
function ju_WeakHashMap$Entry() {
    let a = this; jlr_WeakReference.call(a);
    a.$hash1 = 0;
    a.$isNull = 0;
    a.$value5 = null;
    a.$next2 = null;
}
function ju_LinkedHashMapIterator() {
    let a = this; jl_Object.call(a);
    a.$base1 = null;
    a.$reversed0 = 0;
    a.$expectedModCount0 = 0;
    a.$futureEntry0 = null;
    a.$currentEntry0 = null;
}
let ju_LinkedHashMapIterator_hasNext = var$0 => {
    return var$0.$futureEntry0 === null ? 0 : 1;
},
ju_LinkedHashMapIterator$KeyIterator = $rt_classWithoutFields(ju_LinkedHashMapIterator),
ju_LinkedHashMapIterator$KeyIterator_next = $this => {
    let var$1;
    if ($this.$expectedModCount0 != $this.$base1.$modCount) {
        var$1 = new ju_ConcurrentModificationException;
        jl_Exception__init_(var$1);
        $rt_throw(var$1);
    }
    if (!ju_LinkedHashMapIterator_hasNext($this)) {
        var$1 = new ju_NoSuchElementException;
        jl_Exception__init_(var$1);
        $rt_throw(var$1);
    }
    var$1 = $this.$futureEntry0;
    $this.$currentEntry0 = var$1;
    $this.$futureEntry0 = !$this.$reversed0 ? var$1.$chainForward : var$1.$chainBackward;
    return var$1.$key0;
},
aw_CaveMath = $rt_classWithoutFields(),
aw_CaveMath_SIN_TABLE = null,
aw_CaveMath_multiplyDeBruijnBitPosition = null,
aw_CaveMath_$callClinit = () => {
    aw_CaveMath_$callClinit = $rt_eraseClinit(aw_CaveMath);
    aw_CaveMath__clinit_();
},
aw_CaveMath__clinit_ = () => {
    let var$1;
    aw_CaveMath_SIN_TABLE = $rt_createFloatArray(65536);
    var$1 = 0;
    while (var$1 < 65536) {
        aw_CaveMath_SIN_TABLE.data[var$1] = Math.fround(jl_Math_sin(var$1 * 3.141592653589793 * 2.0 / 65536.0));
        var$1 = var$1 + 1 | 0;
    }
    aw_CaveMath_multiplyDeBruijnBitPosition = $rt_createIntArrayFromData([0, 1, 28, 2, 29, 14, 24, 3, 30, 22, 20, 15, 25, 17, 4, 8, 31, 27, 13, 23, 21, 19, 16, 7, 26, 12, 18, 6, 11, 5, 10, 9]);
},
aw_CaveMath_sin = var$1 => {
    aw_CaveMath_$callClinit();
    return aw_CaveMath_SIN_TABLE.data[(Math.fround(var$1 * 10430.3779296875) | 0) & 65535];
},
aw_CaveMath_floor_double = var$1 => {
    let var$2;
    aw_CaveMath_$callClinit();
    var$2 = var$1 | 0;
    if (var$1 < var$2)
        var$2 = var$2 - 1 | 0;
    return var$2;
},
aw_CaveMath_cos = var$1 => {
    aw_CaveMath_$callClinit();
    return aw_CaveMath_SIN_TABLE.data[(Math.fround(Math.fround(var$1 * 10430.3779296875) + 16384.0) | 0) & 65535];
},
otr_EventQueue$Event = $rt_classWithoutFields(0),
jl_ThreadInterruptHandler = $rt_classWithoutFields(0),
jlr_ReferenceQueue$RemoveCallback = $rt_classWithoutFields();
function ju_AbstractMap$KeySet() {
    ju_AbstractSet.call(this);
    this.$this$0 = null;
}
let ju_AbstractMap$KeySet_iterator = $this => {
    let var$1, $it, var$3, var$4, var$5;
    var$1 = $this.$this$0;
    if (var$1.$cachedEntrySet === null) {
        $it = new ju_TreeMap$EntrySet;
        var$3 = null;
        var$4 = null;
        $it.$modCount5 = (-1);
        $it.$owner0 = var$1;
        $it.$from = var$3;
        $it.$fromIncluded = 1;
        $it.$fromChecked = 0;
        $it.$to = var$4;
        $it.$toIncluded = 1;
        $it.$toChecked = 0;
        $it.$reverse0 = 0;
        var$1.$cachedEntrySet = $it;
    }
    var$1 = var$1.$cachedEntrySet;
    if (var$1.$reverse0) {
        var$5 = !var$1.$toChecked ? ju_TreeMap_pathToFirst(var$1.$owner0, 1) : !var$1.$toIncluded ? ju_TreeMap_pathToNext(var$1.$owner0, var$1.$to, 1) : ju_TreeMap_pathToExactOrNext(var$1.$owner0, var$1.$to, 1);
        $it = ju_TreeMap$EntryIterator__init_(var$1.$owner0, var$5, var$1.$from, var$1.$fromChecked, var$1.$fromIncluded, 1);
    } else {
        var$5 = !var$1.$fromChecked ? ju_TreeMap_pathToFirst(var$1.$owner0, 0) : !var$1.$fromIncluded ? ju_TreeMap_pathToNext(var$1.$owner0, var$1.$from, 0) : ju_TreeMap_pathToExactOrNext(var$1.$owner0, var$1.$from, 0);
        $it = ju_TreeMap$EntryIterator__init_(var$1.$owner0, var$5, var$1.$to, var$1.$toChecked, var$1.$toIncluded, 0);
    }
    var$1 = new ju_AbstractMap$KeySet$1;
    var$1.$this$1 = $this;
    var$1.$val$it = $it;
    return var$1;
},
ju_NoSuchElementException = $rt_classWithoutFields(jl_RuntimeException);
function ju_AbstractMap$KeySet$1() {
    let a = this; jl_Object.call(a);
    a.$val$it = null;
    a.$this$1 = null;
}
let ju_AbstractMap$KeySet$1_hasNext = $this => {
    return $this.$val$it.$depth <= 0 ? 0 : 1;
},
ju_AbstractMap$KeySet$1_next = $this => {
    let var$1, var$2, var$3, var$4, var$5;
    var$1 = $this.$val$it;
    if (var$1.$modCount3 != var$1.$owner1.$modCount2) {
        var$1 = new ju_ConcurrentModificationException;
        jl_Exception__init_(var$1);
        $rt_throw(var$1);
    }
    var$2 = var$1.$depth;
    if (!var$2) {
        var$1 = new ju_NoSuchElementException;
        jl_Exception__init_(var$1);
        $rt_throw(var$1);
    }
    a: {
        var$3 = var$1.$path.data;
        var$4 = var$2 - 1 | 0;
        var$1.$depth = var$4;
        var$5 = var$3[var$4];
        var$1.$last = var$5;
        var$5 = ju_TreeMap$TreeNode_down(var$5, var$1.$reverse);
        if (var$5 !== null)
            while (true) {
                if (var$5 === null)
                    break a;
                var$3 = var$1.$path.data;
                var$2 = var$1.$depth;
                var$1.$depth = var$2 + 1 | 0;
                var$3[var$2] = var$5;
                var$5 = ju_TreeMap$TreeNode_forward(var$5, var$1.$reverse);
            }
    }
    ju_TreeMap$EntryIterator_checkFinished(var$1);
    return var$1.$last.$key;
};
function ju_HashMap$1() {
    ju_AbstractSet.call(this);
    this.$this$01 = null;
}
let ju_HashMap$1_iterator = $this => {
    let var$1, var$2;
    var$1 = new ju_HashMap$KeyIterator;
    var$2 = $this.$this$01;
    var$1.$associatedMap = var$2;
    var$1.$expectedModCount = var$2.$modCount;
    var$1.$futureEntry = null;
    return var$1;
};
function ju_HashMap$AbstractMapIterator() {
    let a = this; jl_Object.call(a);
    a.$position = 0;
    a.$expectedModCount = 0;
    a.$futureEntry = null;
    a.$currentEntry = null;
    a.$prevEntry = null;
    a.$associatedMap = null;
}
let ju_HashMap$AbstractMapIterator_hasNext = $this => {
    let var$1, var$2;
    if ($this.$futureEntry !== null)
        return 1;
    while (true) {
        var$1 = $this.$position;
        var$2 = $this.$associatedMap.$elementData.data;
        if (var$1 >= var$2.length)
            break;
        if (var$2[var$1] !== null)
            return 1;
        $this.$position = var$1 + 1 | 0;
    }
    return 0;
},
ju_HashMap$KeyIterator = $rt_classWithoutFields(ju_HashMap$AbstractMapIterator),
ju_HashMap$KeyIterator_next = $this => {
    let var$1, var$2, var$3, var$4;
    if ($this.$expectedModCount != $this.$associatedMap.$modCount) {
        var$1 = new ju_ConcurrentModificationException;
        jl_Exception__init_(var$1);
        $rt_throw(var$1);
    }
    if (!ju_HashMap$AbstractMapIterator_hasNext($this)) {
        var$1 = new ju_NoSuchElementException;
        jl_Exception__init_(var$1);
        $rt_throw(var$1);
    }
    var$1 = $this.$futureEntry;
    if (var$1 === null) {
        var$2 = $this.$associatedMap.$elementData.data;
        var$3 = $this.$position;
        $this.$position = var$3 + 1 | 0;
        var$1 = var$2[var$3];
        $this.$currentEntry = var$1;
        $this.$futureEntry = var$1.$next1;
        $this.$prevEntry = null;
    } else {
        var$4 = $this.$currentEntry;
        if (var$4 !== null)
            $this.$prevEntry = var$4;
        $this.$currentEntry = var$1;
        $this.$futureEntry = var$1.$next1;
    }
    return $this.$currentEntry.$key0;
};
function ju_TreeMap$EntrySet() {
    let a = this; ju_AbstractSet.call(a);
    a.$modCount5 = 0;
    a.$owner0 = null;
    a.$from = null;
    a.$fromIncluded = 0;
    a.$fromChecked = 0;
    a.$to = null;
    a.$toIncluded = 0;
    a.$toChecked = 0;
    a.$reverse0 = 0;
}
function ju_TreeMap$EntryIterator() {
    let a = this; jl_Object.call(a);
    a.$modCount3 = 0;
    a.$owner1 = null;
    a.$path = null;
    a.$last = null;
    a.$to0 = null;
    a.$toChecked0 = 0;
    a.$toIncluded0 = 0;
    a.$depth = 0;
    a.$reverse = 0;
}
let ju_TreeMap$EntryIterator__init_0 = ($this, $owner, $path, $to, $toChecked, $toIncluded, $reverse) => {
    let var$7, var$8;
    $this.$owner1 = $owner;
    $this.$modCount3 = $owner.$modCount2;
    $owner = $owner.$root;
    var$7 = $owner !== null ? $owner.$height0 : 0;
    var$8 = $path.data;
    $this.$path = ju_Arrays_copyOf($path, var$7);
    $this.$depth = var$8.length;
    $this.$to0 = $to;
    $this.$toChecked0 = $toChecked;
    $this.$toIncluded0 = $toIncluded;
    $this.$reverse = $reverse;
    ju_TreeMap$EntryIterator_checkFinished($this);
},
ju_TreeMap$EntryIterator__init_ = (var_0, var_1, var_2, var_3, var_4, var_5) => {
    let var_6 = new ju_TreeMap$EntryIterator();
    ju_TreeMap$EntryIterator__init_0(var_6, var_0, var_1, var_2, var_3, var_4, var_5);
    return var_6;
},
ju_TreeMap$EntryIterator_checkFinished = $this => {
    let var$1, var$2, var$3, var$4, $cmp;
    if ($this.$toChecked0) {
        var$1 = $this.$depth;
        if (var$1) {
            var$2 = $this.$owner1.$comparator;
            var$3 = $this.$path.data[var$1 - 1 | 0].$key;
            var$4 = $this.$to0;
            $cmp = ju_Comparator$NaturalOrder_compare(var$2, var$3, var$4);
            if ($this.$reverse)
                $cmp =  -$cmp | 0;
            if (!$this.$toIncluded0) {
                if ($cmp >= 0)
                    $this.$depth = 0;
            } else if ($cmp > 0)
                $this.$depth = 0;
            return;
        }
    }
};
$rt_packages([-1, "java", 0, "lang"
]);
$rt_metadata([jl_Object, "Object", 1, 0, [], 1, 0, 0, ["$equals", $rt_wrapFunction1(jl_Object_equals)],
ji_Serializable, 0, jl_Object, [], 1537, 0, 0, 0,
jl_Comparable, 0, jl_Object, [], 1537, 0, 0, 0,
jl_CharSequence, 0, jl_Object, [], 1537, 0, 0, 0,
jl_String, 0, jl_Object, [ji_Serializable, jl_Comparable, jl_CharSequence], 17, 0, () => jl_String_$callClinit(), ["$toString", $rt_wrapFunction0(jl_String_toString), "$equals", $rt_wrapFunction1(jl_String_equals), "$hashCode0", $rt_wrapFunction0(jl_String_hashCode)],
jlr_AnnotatedElement, 0, jl_Object, [], 1537, 0, 0, 0,
jlr_GenericDeclaration, 0, jl_Object, [jlr_AnnotatedElement], 1537, 0, 0, 0,
jlr_Type, 0, jl_Object, [], 1537, 0, 0, 0,
jl_Class, 0, jl_Object, [jlr_GenericDeclaration, jlr_Type], 17, 0, 0, 0,
jl_Number, 0, jl_Object, [ji_Serializable], 1025, 0, 0, 0,
jl_Integer, 0, jl_Number, [jl_Comparable], 1, 0, () => jl_Integer_$callClinit(), ["$toString", $rt_wrapFunction0(jl_Integer_toString), "$hashCode0", $rt_wrapFunction0(jl_Integer_hashCode), "$equals", $rt_wrapFunction1(jl_Integer_equals)],
jl_AbstractStringBuilder, 0, jl_Object, [ji_Serializable, jl_CharSequence], 0, 0, 0, ["$ensureCapacity", $rt_wrapFunction1(jl_AbstractStringBuilder_ensureCapacity), "$toString", $rt_wrapFunction0(jl_AbstractStringBuilder_toString)],
jl_Appendable, 0, jl_Object, [], 1537, 0, 0, 0,
jl_StringBuilder, 0, jl_AbstractStringBuilder, [jl_Appendable], 1, 0, 0, ["$toString", $rt_wrapFunction0(jl_StringBuilder_toString), "$ensureCapacity", $rt_wrapFunction1(jl_StringBuilder_ensureCapacity)],
jl_Throwable, 0, jl_Object, [], 1, 0, 0, 0,
jl_Exception, 0, jl_Throwable, [], 1, 0, 0, 0,
jl_RuntimeException, 0, jl_Exception, [], 1, 0, 0, 0,
otrr_ReflectionInfo, 0, jl_Object, [], 1025, 0, 0, 0,
otrr_ClassInfo, 0, otrr_ReflectionInfo, [], 17, 0, 0, 0,
otr_StringInfo, 0, otrr_ReflectionInfo, [], 17, 0, 0, 0,
aw_Rwg2Exports, 0, jl_Object, [], 1, 0, () => aw_Rwg2Exports_$callClinit(), 0,
jl_ClassCastException, 0, jl_RuntimeException, [], 1, 0, 0, 0,
otp_Platform, 0, jl_Object, [], 17, 0, 0, 0,
otji_JS, 0, jl_Object, [], 17, 0, 0, 0,
otci_IntegerUtil, 0, jl_Object, [], 17, 0, 0, 0,
jl_System, 0, jl_Object, [], 17, 0, 0, 0,
nmb_Block, 0, jl_Object, [], 1, 0, () => nmb_Block_$callClinit(), 0,
jl_Iterable, 0, jl_Object, [], 1537, 0, 0, 0,
ju_Collection, 0, jl_Object, [jl_Iterable], 1537, 0, 0, 0,
ju_AbstractCollection, 0, jl_Object, [ju_Collection], 1025, 0, 0, 0,
ju_Set, 0, jl_Object, [ju_Collection], 1537, 0, 0, 0,
ju_AbstractSet, 0, ju_AbstractCollection, [ju_Set], 1025, 0, 0, ["$equals", $rt_wrapFunction1(ju_AbstractSet_equals)],
jl_Cloneable, 0, jl_Object, [], 1537, 0, 0, 0,
ju_SequencedCollection, 0, jl_Object, [ju_Collection], 1537, 0, 0, 0,
ju_SequencedSet, 0, jl_Object, [ju_SequencedCollection, ju_Set], 1537, 0, 0, 0,
ju_SortedSet, 0, jl_Object, [ju_Set, ju_SequencedSet], 1537, 0, 0, 0,
ju_NavigableSet, 0, jl_Object, [ju_SortedSet], 1537, 0, 0, 0,
ju_TreeSet, 0, ju_AbstractSet, [jl_Cloneable, ju_NavigableSet], 1, 0, () => ju_TreeSet_$callClinit(), 0,
rs_Support, 0, jl_Object, [], 1, 0, 0, 0,
rbr_RealisticBiomeBase, 0, jl_Object, [], 1, 0, () => rbr_RealisticBiomeBase_$callClinit(), ["$rMapGen", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12) { rbr_RealisticBiomeBase_rMapGen(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12); }, "$rNoise0", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8) { return rbr_RealisticBiomeBase_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8); },
"$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbr_RealisticBiomeBase_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14); }],
nmwb_BiomeGenBase, 0, jl_Object, [], 1, 0, () => nmwb_BiomeGenBase_$callClinit(), 0,
ju_List, 0, jl_Object, [ju_SequencedCollection], 1537, 0, 0, 0,
ju_AbstractList, 0, ju_AbstractCollection, [ju_List], 1025, 0, 0, ["$iterator", $rt_wrapFunction0(ju_AbstractList_iterator)],
ju_RandomAccess, 0, jl_Object, [], 1537, 0, 0, 0,
ju_ArrayList, 0, ju_AbstractList, [jl_Cloneable, ji_Serializable, ju_RandomAccess], 1, 0, 0, ["$get5", $rt_wrapFunction1(ju_ArrayList_get), "$size", $rt_wrapFunction0(ju_ArrayList_size)],
ju_Arrays, 0, jl_Object, [], 1, 0, 0, 0,
ru_ContinentalNoise, 0, jl_Object, [], 1, 0, 0, 0,
jl_Math, 0, jl_Object, [], 17, 0, 0, 0,
jl_IllegalStateException, 0, jl_RuntimeException, [], 1, 0, 0, 0,
aw_RiverLandmark, 0, jl_Object, [], 16, 0, 0, 0]);
$rt_metadata([jl_Float, 0, jl_Number, [jl_Comparable], 1, 0, () => jl_Float_$callClinit(), ["$equals", $rt_wrapFunction1(jl_Float_equals)],
jur_RandomGenerator, 0, jl_Object, [], 1537, 0, 0, 0,
ju_Random, 0, jl_Object, [jur_RandomGenerator, ji_Serializable], 1, 0, 0, 0,
jl_Long, 0, jl_Number, [jl_Comparable], 1, 0, () => jl_Long_$callClinit(), ["$toString", $rt_wrapFunction0(jl_Long_toString0), "$hashCode0", $rt_wrapFunction0(jl_Long_hashCode), "$equals", $rt_wrapFunction1(jl_Long_equals)],
ju_Map, 0, jl_Object, [], 1537, 0, 0, 0,
ju_AbstractMap, 0, jl_Object, [ju_Map], 1025, 0, 0, 0,
ju_HashMap, 0, ju_AbstractMap, [jl_Cloneable, ji_Serializable], 1, 0, 0, ["$newElementArray", $rt_wrapFunction1(ju_HashMap_newElementArray)],
ju_SequencedMap, 0, jl_Object, [ju_Map], 1537, 0, 0, 0,
ju_LinkedHashMap, 0, ju_HashMap, [ju_SequencedMap], 1, 0, 0, ["$newElementArray", $rt_wrapFunction1(ju_LinkedHashMap_newElementArray), "$removeEldestEntry", $rt_wrapFunction1(ju_LinkedHashMap_removeEldestEntry)],
aw_Rwg2Exports$3, 0, ju_LinkedHashMap, [], 0, 0, 0, ["$removeEldestEntry", $rt_wrapFunction1(aw_Rwg2Exports$3_removeEldestEntry)],
nmi_Blocks, 0, jl_Object, [], 1, 0, () => nmi_Blocks_$callClinit(), 0,
ju_Comparator, 0, jl_Object, [], 1537, 0, 0, 0,
jl_String$_clinit_$lambda$_118_0, 0, jl_Object, [ju_Comparator], 1, 0, 0, 0,
jl_Character, 0, jl_Object, [jl_Comparable], 1, 0, () => jl_Character_$callClinit(), 0,
otji_JSWrapper, 0, jl_Object, [], 17, 0, 0, 0,
aw_Rwg2Exports$1, 0, ju_LinkedHashMap, [], 0, 0, 0, ["$removeEldestEntry", $rt_wrapFunction1(aw_Rwg2Exports$1_removeEldestEntry)],
aw_Rwg2Exports$2, 0, ju_LinkedHashMap, [], 0, 0, 0, ["$removeEldestEntry", $rt_wrapFunction1(aw_Rwg2Exports$2_removeEldestEntry)],
aw_BlendCache, 0, jl_Object, [], 1, 0, () => aw_BlendCache_$callClinit(), 0,
aw_BlendWeights, 0, jl_Object, [], 17, 0, () => aw_BlendWeights_$callClinit(), 0,
aw_GpuBlendBatch, 0, jl_Object, [], 17, 0, () => aw_GpuBlendBatch_$callClinit(), 0,
aw_OceanCache, 0, jl_Object, [], 17, 0, () => aw_OceanCache_$callClinit(), 0,
rw_ChunkManagerRealistic, 0, jl_Object, [], 1, 0, 0, 0,
rw_ChunkGeneratorRealistic, 0, jl_Object, [], 1, 0, 0, 0,
nmwg_MapGenBase, 0, jl_Object, [], 1, 0, 0, 0,
nmwg_MapGenCaves, 0, nmwg_MapGenBase, [], 1, 0, 0, 0,
rbb_BaseBiomes, 0, jl_Object, [], 1, 0, 0, 0,
jl_AutoCloseable, 0, jl_Object, [], 1537, 0, 0, 0,
ji_Closeable, 0, jl_Object, [jl_AutoCloseable], 1537, 0, 0, 0,
ji_Flushable, 0, jl_Object, [], 1537, 0, 0, 0,
ji_OutputStream, 0, jl_Object, [ji_Closeable, ji_Flushable], 1025, 0, 0, 0,
ji_FilterOutputStream, 0, ji_OutputStream, [], 1, 0, 0, 0,
ji_PrintStream, 0, ji_FilterOutputStream, [jl_Appendable], 1, 0, 0, 0,
otcic_JsConsolePrintStream, 0, ji_PrintStream, [], 1025, 0, 0, 0,
otcic_JSStdoutPrintStream, 0, otcic_JsConsolePrintStream, [], 1, 0, 0, 0,
ju_SortedMap, 0, jl_Object, [ju_SequencedMap], 1537, 0, 0, 0,
ju_NavigableMap, 0, jl_Object, [ju_SortedMap], 1537, 0, 0, 0,
ju_TreeMap, 0, ju_AbstractMap, [jl_Cloneable, ji_Serializable, ju_NavigableMap], 1, 0, 0, 0,
ju_Objects, 0, jl_Object, [], 17, 0, 0, 0,
ju_Arrays$ArrayAsList, 0, ju_AbstractList, [ju_RandomAccess, ji_Serializable], 0, 0, 0, ["$get5", $rt_wrapFunction1(ju_Arrays$ArrayAsList_get), "$size", $rt_wrapFunction0(ju_Arrays$ArrayAsList_size)],
ru_ContinentalNoise$LandformSample, 0, jl_Object, [], 16, 0, 0, 0,
jl_ThreadLocal, 0, jl_Object, [], 1, 0, () => jl_ThreadLocal_$callClinit(), 0,
ru_ContinentalNoise$1, 0, jl_ThreadLocal, [], 0, 0, 0, ["$initialValue", $rt_wrapFunction0(ru_ContinentalNoise$1_initialValue)],
ru_ContinentalNoise$2, 0, jl_ThreadLocal, [], 0, 0, 0, 0,
ru_ContinentalNoise$3, 0, jl_ThreadLocal, [], 0, 0, 0, ["$initialValue", $rt_wrapFunction0(ru_ContinentalNoise$3_initialValue)],
ru_ContinentalNoise$4, 0, jl_ThreadLocal, [], 0, 0, 0, ["$initialValue", $rt_wrapFunction0(ru_ContinentalNoise$4_initialValue)],
ru_ContinentalNoise$5, 0, jl_ThreadLocal, [], 0, 0, 0, ["$initialValue", $rt_wrapFunction0(ru_ContinentalNoise$5_initialValue)],
ru_ContinentalNoise$6, 0, jl_ThreadLocal, [], 0, 0, 0, ["$initialValue", $rt_wrapFunction0(ru_ContinentalNoise$6_initialValue)],
ru_ContinentalNoise$7, 0, jl_ThreadLocal, [], 0, 0, 0, ["$initialValue", $rt_wrapFunction0(ru_ContinentalNoise$7_initialValue)],
ru_ContinentalNoise$8, 0, jl_ThreadLocal, [], 0, 0, 0, ["$initialValue", $rt_wrapFunction0(ru_ContinentalNoise$8_initialValue)],
ru_ContinentalNoise$9, 0, jl_ThreadLocal, [], 0, 0, 0, ["$initialValue", $rt_wrapFunction0(ru_ContinentalNoise$9_initialValue)]]);
$rt_metadata([rc_ContinentalConfig, 0, jl_Object, [], 1, 0, () => rc_ContinentalConfig_$callClinit(), 0,
ru_NoiseGenerator, 0, jl_Object, [], 1537, 0, 0, 0,
ru_PerlinNoise, 0, jl_Object, [ru_NoiseGenerator], 1, 0, 0, 0,
ru_PoissonPointNoise, 0, jl_Object, [], 1, 0, 0, 0,
ru_IslandPointNoise, 0, jl_Object, [], 16, 0, 0, 0,
ru_ContinentLandmarkNoise, 0, jl_Object, [], 16, 0, 0, 0,
rs_RiverJunctionLandmark, 0, jl_Object, [], 17, 0, 0, 0,
jl_Byte, 0, jl_Number, [jl_Comparable], 1, 0, () => jl_Byte_$callClinit(), ["$equals", $rt_wrapFunction1(jl_Byte_equals)],
jl_IllegalArgumentException, 0, jl_RuntimeException, [], 1, 0, 0, 0,
otj_JSObject, 0, jl_Object, [], 1537, 0, 0, 0,
otjc_JSNumber, 0, jl_Object, [otj_JSObject], 1025, 0, 0, 0,
aw_Rwg2Exports$DungeonPoint, 0, jl_Object, [], 17, 0, 0, 0,
rbro_RealisticBiomeOcean, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbro_RealisticBiomeOcean_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rNoise0", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8) { return rbro_RealisticBiomeOcean_rNoise0(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10,
var_11, var_12, var_13, var_14) { rbro_RealisticBiomeOcean_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14); }],
ju_Collections, 0, jl_Object, [], 17, 0, () => ju_Collections_$callClinit(), 0,
aw_FloatPrecision, 0, jl_Object, [], 17, 0, 0, 0,
aw_JavaRandom, 0, jl_Object, [], 1, 0, 0, ["$setSeed", $rt_wrapFunction1(aw_JavaRandom_setSeed), "$next0", $rt_wrapFunction1(aw_JavaRandom_next)],
cmhu_StdLCG, 0, aw_JavaRandom, [], 1, 0, 0, ["$next0", $rt_wrapFunction1(cmhu_StdLCG_next), "$setSeed", $rt_wrapFunction1(cmhu_StdLCG_setSeed)],
ra_RWGBiomes, 0, jl_Object, [], 1, 0, 0, 0,
rbrl_RealisticBiomeTest, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrl_RealisticBiomeTest_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrl_RealisticBiomeTest_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14); }],
rbrl_RealisticBiomeTestRiver, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrl_RealisticBiomeTestRiver_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }],
rbro_RealisticBiomeOceanTest, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbro_RealisticBiomeOceanTest_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbro_RealisticBiomeOceanTest_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14);
}],
rbrc_RealisticBiomeCoastTest, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrc_RealisticBiomeCoastTest_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrc_RealisticBiomeCoastTest_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14);
}],
rbrl_RealisticBiomePolar, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrl_RealisticBiomePolar_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrl_RealisticBiomePolar_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14); }],
rbrl_RealisticBiomeSnowHills, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrl_RealisticBiomeSnowHills_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrl_RealisticBiomeSnowHills_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14);
}],
rbrl_RealisticBiomeSnowRivers, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrl_RealisticBiomeSnowRivers_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrl_RealisticBiomeSnowRivers_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13,
var_14); }],
rbrl_RealisticBiomeSnowLakes, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrl_RealisticBiomeSnowLakes_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrl_RealisticBiomeSnowLakes_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14);
}],
rbrl_RealisticBiomeRedwoodSnow, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrl_RealisticBiomeRedwoodSnow_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrl_RealisticBiomeRedwoodSnow_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13,
var_14); }],
rbrl_RealisticBiomeTundraHills, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrl_RealisticBiomeTundraHills_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrl_RealisticBiomeTundraHills_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13,
var_14); }],
rbrl_RealisticBiomeTundraPlains, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrl_RealisticBiomeTundraPlains_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrl_RealisticBiomeTundraPlains_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13,
var_14); }],
rbrl_RealisticBiomeTaigaHills, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrl_RealisticBiomeTaigaHills_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrl_RealisticBiomeTaigaHills_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13,
var_14); }],
rbrl_RealisticBiomeTaigaPlains, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrl_RealisticBiomeTaigaPlains_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrl_RealisticBiomeTaigaPlains_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13,
var_14); }],
rbrl_RealisticBiomeRedwood, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrl_RealisticBiomeRedwood_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrl_RealisticBiomeRedwood_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14);
}],
rbrf_RealisticBiomeDarkRedwood, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrf_RealisticBiomeDarkRedwood_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrf_RealisticBiomeDarkRedwood_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13,
var_14); }],
rbrf_RealisticBiomeDarkRedwoodPlains, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrf_RealisticBiomeDarkRedwoodPlains_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrf_RealisticBiomeDarkRedwoodPlains_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11,
var_12, var_13, var_14); }],
rbrf_RealisticBiomeWoodHills, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrf_RealisticBiomeWoodHills_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrf_RealisticBiomeWoodHills_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14);
}],
rbrf_RealisticBiomeWoodMountains, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrf_RealisticBiomeWoodMountains_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrf_RealisticBiomeWoodMountains_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12,
var_13, var_14); }],
rbrs_RealisticBiomeDuneValleyForest, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrs_RealisticBiomeDuneValleyForest_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrs_RealisticBiomeDuneValleyForest_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11,
var_12, var_13, var_14); }],
rbrs_RealisticBiomeSavanna, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrs_RealisticBiomeSavanna_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrs_RealisticBiomeSavanna_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14);
}],
rbrs_RealisticBiomeSavannaForest, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrs_RealisticBiomeSavannaForest_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrs_RealisticBiomeSavannaForest_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12,
var_13, var_14); }],
rbrs_RealisticBiomeSavannaDunes, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrs_RealisticBiomeSavannaDunes_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrs_RealisticBiomeSavannaDunes_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13,
var_14); }],
rbrs_RealisticBiomeStoneMountains, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrs_RealisticBiomeStoneMountains_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrs_RealisticBiomeStoneMountains_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12,
var_13, var_14); }],
rbrs_RealisticBiomeStoneMountainsCactus, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrs_RealisticBiomeStoneMountainsCactus_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrs_RealisticBiomeStoneMountainsCactus_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10,
var_11, var_12, var_13, var_14); }],
rbrs_RealisticBiomeHotForest, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrs_RealisticBiomeHotForest_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrs_RealisticBiomeHotForest_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14);
}],
rbrl_RealisticBiomeHotRedwood, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrl_RealisticBiomeHotRedwood_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrl_RealisticBiomeHotRedwood_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13,
var_14); }],
rbrs_RealisticBiomeCanyonForest, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrs_RealisticBiomeCanyonForest_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrs_RealisticBiomeCanyonForest_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13,
var_14); }],
rbrs_RealisticBiomeMesaPlains, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrs_RealisticBiomeMesaPlains_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrs_RealisticBiomeMesaPlains_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13,
var_14); }],
rbrd_RealisticBiomeDesert, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrd_RealisticBiomeDesert_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrd_RealisticBiomeDesert_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14); }],
rbrd_RealisticBiomeDesertMountains, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrd_RealisticBiomeDesertMountains_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrd_RealisticBiomeDesertMountains_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12,
var_13, var_14); }],
rbrd_RealisticBiomeDuneValley, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrd_RealisticBiomeDuneValley_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrd_RealisticBiomeDuneValley_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13,
var_14); }],
rbrd_RealisticBiomeOasis, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrd_RealisticBiomeOasis_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrd_RealisticBiomeOasis_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14); }]]);
$rt_metadata([rbrr_RealisticBiomeRedDesertMountains, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrr_RealisticBiomeRedDesertMountains_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrr_RealisticBiomeRedDesertMountains_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9,
var_10, var_11, var_12, var_13, var_14); }],
rbrr_RealisticBiomeRedOasis, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrr_RealisticBiomeRedOasis_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrr_RealisticBiomeRedOasis_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14);
}],
rbrr_RealisticBiomeCanyon, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrr_RealisticBiomeCanyon_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrr_RealisticBiomeCanyon_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14); }],
rbrr_RealisticBiomeMesa, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrr_RealisticBiomeMesa_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrr_RealisticBiomeMesa_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14); }],
rbrl_RealisticBiomeHighRainforest, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrl_RealisticBiomeHighRainforest_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrl_RealisticBiomeHighRainforest_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12,
var_13, var_14); }],
rbrl_RealisticBiomeJungleHills, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrl_RealisticBiomeJungleHills_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrl_RealisticBiomeJungleHills_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13,
var_14); }],
rbrl_RealisticBiomeJungleCanyon, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrl_RealisticBiomeJungleCanyon_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrl_RealisticBiomeJungleCanyon_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13,
var_14); }],
rbrl_RealisticBiomeRedwoodJungle, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrl_RealisticBiomeRedwoodJungle_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrl_RealisticBiomeRedwoodJungle_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12,
var_13, var_14); }],
rbrc_RealisticBiomeCoastIce, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrc_RealisticBiomeCoastIce_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrc_RealisticBiomeCoastIce_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14);
}],
rbrc_RealisticBiomeCoastColdSlope, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrc_RealisticBiomeCoastColdSlope_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrc_RealisticBiomeCoastColdSlope_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12,
var_13, var_14); }],
rbrc_RealisticBiomeCoastColdCliff, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrc_RealisticBiomeCoastColdCliff_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrc_RealisticBiomeCoastColdCliff_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12,
var_13, var_14); }],
rbrc_RealisticBiomeCoastDunes, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrc_RealisticBiomeCoastDunes_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrc_RealisticBiomeCoastDunes_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13,
var_14); }],
rbrc_RealisticBiomeCoastMangrove, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrc_RealisticBiomeCoastMangrove_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrc_RealisticBiomeCoastMangrove_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12,
var_13, var_14); }],
rbrc_RealisticBiomeCoastOasis, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrc_RealisticBiomeCoastOasis_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrc_RealisticBiomeCoastOasis_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13,
var_14); }],
rbro_RealisticBiomeIslandTropical, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rMapGen", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12) { rbro_RealisticBiomeIslandTropical_rMapGen(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12); }, "$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbro_RealisticBiomeIslandTropical_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace",
function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbro_RealisticBiomeIslandTropical_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14); }],
gtmh_TLongObjectHashMap, 0, jl_Object, [], 1, 0, 0, 0,
ru_PoissonPointNoise$1, 0, ju_LinkedHashMap, [], 0, 0, 0, ["$removeEldestEntry", $rt_wrapFunction1(ru_PoissonPointNoise$1_removeEldestEntry)],
jl_CloneNotSupportedException, 0, jl_Exception, [], 1, 0, 0, 0,
jl_NumberFormatException, 0, jl_IllegalArgumentException, [], 1, 0, 0, 0,
jl_IndexOutOfBoundsException, 0, jl_RuntimeException, [], 1, 0, 0, 0,
aw_MapBlendPlan, 0, jl_Object, [], 17, 0, () => aw_MapBlendPlan_$callClinit(), 0,
ju_HashSet, 0, ju_AbstractSet, [jl_Cloneable, ji_Serializable], 1, 0, 0, 0,
rbro_RealisticBiomeIslandVolcano, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbro_RealisticBiomeIslandVolcano_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbro_RealisticBiomeIslandVolcano_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12,
var_13, var_14); }],
aw_MapBiomeSafety, 0, jl_Object, [], 17, 0, 0, 0,
aw_GpuBlendBatch$Job, 0, jl_Object, [], 16, 0, 0, 0,
jl_Enum, 0, jl_Object, [jl_Comparable, ji_Serializable], 1025, 0, 0, 0,
rs_RiverJunctionLandmark$Centerpiece, 0, jl_Enum, [], 65553, 0, () => rs_RiverJunctionLandmark$Centerpiece_$callClinit(), 0,
aw_BlendCache$1, 0, ju_LinkedHashMap, [], 0, 0, 0, ["$removeEldestEntry", $rt_wrapFunction1(aw_BlendCache$1_removeEldestEntry)],
aw_BlendWeights$Entry, 0, jl_Object, [], 16, 0, 0, 0,
rc_ClimateBandConfig, 0, jl_Object, [], 1, 0, () => rc_ClimateBandConfig_$callClinit(), 0,
ru_NoiseSelector, 0, jl_Object, [], 1, 0, 0, 0,
ru_CellNoise, 0, jl_Object, [], 1, 0, 0, 0,
ru_ClimateBands, 0, jl_Object, [], 17, 0, 0, 0,
rs_Support$BiomeLists, 0, jl_Object, [], 17, 0, 0, 0,
nmw_World, 0, jl_Object, [], 1, 0, 0, 0,
ru_CanyonColor, 0, jl_Object, [], 1, 0, () => ru_CanyonColor_$callClinit(), 0,
nmu_MathHelper, 0, jl_Object, [], 1, 0, 0, 0,
aw_BiomeTemperatures, 0, jl_Object, [], 1, 0, 0, 0,
aw_BiomeSurfaces, 0, jl_Object, [], 1, 0, 0, 0,
rs_Support$BiomeCategory, 0, jl_Enum, [], 65553, 0, () => rs_Support$BiomeCategory_$callClinit(), 0,
rs_Support$BiomePlacement, 0, jl_Enum, [], 65553, 0, () => rs_Support$BiomePlacement_$callClinit(), 0,
rs_RealisticBiomeSupport, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rs_RealisticBiomeSupport_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rs_RealisticBiomeSupport_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14); }],
rt_TerrainBase, 0, jl_Object, [], 1, 0, 0, 0,
rt_TerrainSmallIsland, 0, rt_TerrainBase, [], 1, 0, 0, ["$generateNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rt_TerrainSmallIsland_generateNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }],
rs_SurfaceBase, 0, jl_Object, [], 1, 0, 0, 0,
rs_SurfaceGrassland, 0, rs_SurfaceBase, [], 1, 0, 0, ["$paintTerrain", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rs_SurfaceGrassland_paintTerrain(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14); }],
rt_TerrainHighland, 0, rt_TerrainBase, [], 1, 0, 0, ["$generateNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rt_TerrainHighland_generateNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }],
rt_TerrainMarsh, 0, rt_TerrainBase, [], 1, 0, 0, ["$generateNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rt_TerrainMarsh_generateNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }],
cmfc_Loader, 0, jl_Object, [], 1, 0, 0, 0,
rs_SupportBOP, 0, jl_Object, [], 1, 0, 0, 0]);
$rt_metadata([rs_SupportTC, 0, jl_Object, [], 1, 0, 0, 0,
jnc_Charset, 0, jl_Object, [jl_Comparable], 1025, 0, 0, 0,
ju_Comparator$NaturalOrder, 0, jl_Object, [ju_Comparator], 1, 0, () => ju_Comparator$NaturalOrder_$callClinit(), 0,
rs_SurfaceMountainSnow, 0, rs_SurfaceBase, [], 1, 0, 0, ["$paintTerrain", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rs_SurfaceMountainSnow_paintTerrain(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14); }],
rt_TerrainHilly, 0, rt_TerrainBase, [], 1, 0, 0, ["$generateNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rt_TerrainHilly_generateNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }],
rs_SurfaceMountainStoneMix1, 0, rs_SurfaceBase, [], 1, 0, 0, 0,
rt_TerrainPolar, 0, rt_TerrainBase, [], 1, 0, 0, 0,
rs_SurfacePolar, 0, rs_SurfaceBase, [], 1, 0, 0, 0,
rt_TerrainMountainSpikes, 0, rt_TerrainBase, [], 1, 0, 0, ["$generateNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rt_TerrainMountainSpikes_generateNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }],
rt_TerrainMountainRiver, 0, rt_TerrainBase, [], 1, 0, 0, ["$generateNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rt_TerrainMountainRiver_generateNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }],
rt_TerrainFlatLakes, 0, rt_TerrainBase, [], 1, 0, 0, 0,
rt_TerrainMountain, 0, rt_TerrainBase, [], 1, 0, 0, 0,
rs_SurfaceTundra, 0, rs_SurfaceBase, [], 1, 0, 0, 0,
rs_SurfaceMountainStone, 0, rs_SurfaceBase, [], 1, 0, 0, ["$paintTerrain", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rs_SurfaceMountainStone_paintTerrain(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14); }],
rt_TerrainGrasslandFlats, 0, rt_TerrainBase, [], 1, 0, 0, 0,
rt_TerrainDuneValley, 0, rt_TerrainBase, [], 1, 0, 0, ["$generateNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rt_TerrainDuneValley_generateNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }],
rs_SurfaceDuneValley, 0, rs_SurfaceBase, [], 1, 0, 0, ["$paintTerrain", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rs_SurfaceDuneValley_paintTerrain(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14); }],
rs_SurfaceGrasslandMix1, 0, rs_SurfaceBase, [], 1, 0, 0, ["$paintTerrain", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rs_SurfaceGrasslandMix1_paintTerrain(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14); }],
rt_TerrainGrasslandMountains, 0, rt_TerrainBase, [], 1, 0, 0, 0,
rsr_SurfaceRiverOasis, 0, rs_SurfaceBase, [], 1, 0, 0, ["$paintTerrain", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rsr_SurfaceRiverOasis_paintTerrain(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14); }],
rs_SurfaceGrasslandMixBig, 0, rs_SurfaceBase, [], 1, 0, 0, 0,
rt_TerrainCanyon, 0, rt_TerrainBase, [], 1, 0, 0, ["$generateNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rt_TerrainCanyon_generateNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }],
rs_SurfaceCanyon, 0, rs_SurfaceBase, [], 1, 0, 0, ["$paintTerrain", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rs_SurfaceCanyon_paintTerrain(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14); }],
rt_TerrainMesa, 0, rt_TerrainBase, [], 1, 0, 0, 0,
rs_SurfaceDesertMountain, 0, rs_SurfaceBase, [], 1, 0, 0, 0,
rt_TerrainDunes, 0, rt_TerrainBase, [], 1, 0, 0, 0,
rs_SurfaceDesert, 0, rs_SurfaceBase, [], 1, 0, 0, 0,
rs_SurfaceDesertOasis, 0, rs_SurfaceBase, [], 1, 0, 0, 0,
rs_SurfaceRedDesert, 0, rs_SurfaceBase, [], 1, 0, 0, 0,
rs_SurfaceMesa, 0, rs_SurfaceBase, [], 1, 0, 0, 0,
rs_SurfaceGrassCanyon, 0, rs_SurfaceBase, [], 1, 0, 0, 0,
rs_SurfaceIslandMountainStone, 0, rs_SurfaceBase, [], 1, 0, 0, 0,
jl_NullPointerException, 0, jl_RuntimeException, [], 1, 0, 0, 0,
otjc_JSString, 0, jl_Object, [otj_JSObject], 1025, 0, 0, 0,
rm_LavaCaveLandmark, 0, jl_Object, [], 17, 0, 0, 0,
rc_SettingsConfig, 0, jl_Object, [], 1, 0, () => rc_SettingsConfig_$callClinit(), 0,
aw_DungeonReach, 0, jl_Object, [], 17, 0, () => aw_DungeonReach_$callClinit(), 0,
rc_LandmarkDecorationsConfig, 0, jl_Object, [], 1, 0, () => rc_LandmarkDecorationsConfig_$callClinit(), 0,
ju_TemplateCollections$AbstractImmutableSet, 0, ju_AbstractSet, [], 1024, 0, 0, 0,
ju_Collections$1, 0, ju_TemplateCollections$AbstractImmutableSet, [], 0, 0, 0, 0,
ju_TemplateCollections$AbstractImmutableMap, 0, ju_AbstractMap, [], 1024, 0, 0, 0,
ju_Collections$2, 0, ju_TemplateCollections$AbstractImmutableMap, [], 0, 0, 0, 0,
ju_TemplateCollections$AbstractImmutableList, 0, ju_AbstractList, [ju_RandomAccess], 1024, 0, 0, 0,
ju_Collections$3, 0, ju_TemplateCollections$AbstractImmutableList, [], 0, 0, 0, 0,
ju_Iterator, 0, jl_Object, [], 1537, 0, 0, 0,
ju_Collections$4, 0, jl_Object, [ju_Iterator], 0, 0, 0, 0,
ju_ListIterator, 0, jl_Object, [ju_Iterator], 1537, 0, 0, 0,
ju_Collections$5, 0, jl_Object, [ju_ListIterator], 0, 0, 0, 0,
ju_Collections$_clinit_$lambda$_59_0, 0, jl_Object, [ju_Comparator], 1, 0, 0, 0,
rw_ChunkManagerRealistic$1, 0, jl_ThreadLocal, [], 0, 0, 0, ["$initialValue", $rt_wrapFunction0(rw_ChunkManagerRealistic$1_initialValue)]]);
$rt_metadata([rw_ChunkManagerRealistic$2, 0, jl_ThreadLocal, [], 0, 0, 0, ["$initialValue", $rt_wrapFunction0(rw_ChunkManagerRealistic$2_initialValue)],
rw_ChunkManagerRealistic$3, 0, jl_ThreadLocal, [], 0, 0, 0, ["$initialValue", $rt_wrapFunction0(rw_ChunkManagerRealistic$3_initialValue)],
gtmh_TLongByteHashMap, 0, jl_Object, [], 1, 0, 0, 0,
gtmh_TLongFloatHashMap, 0, jl_Object, [], 1, 0, 0, 0,
jl_Error, 0, jl_Throwable, [], 1, 0, 0, 0,
bac_BOPCBiomes, 0, jl_Object, [], 1, 0, () => bac_BOPCBiomes_$callClinit(), 0,
bac_BOPCBlocks, 0, jl_Object, [], 1, 0, () => bac_BOPCBlocks_$callClinit(), 0,
rbro_RealisticBiomeBOPOcean, 0, rbro_RealisticBiomeOcean, [], 1, 0, 0, 0,
rt_TerrainSwampMountain, 0, rt_TerrainBase, [], 1, 0, 0, ["$generateNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rt_TerrainSwampMountain_generateNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }],
rt_TerrainSwampRiver, 0, rt_TerrainBase, [], 1, 0, 0, ["$generateNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rt_TerrainSwampRiver_generateNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }],
rt_TerrainGrasslandHills, 0, rt_TerrainBase, [], 1, 0, 0, ["$generateNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rt_TerrainGrasslandHills_generateNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }],
rse_EditBase, 0, jl_Object, [], 1, 0, 0, 0,
rse_EditRiverOasis, 0, rse_EditBase, [], 1, 0, 0, 0,
rbrs_RealisticBiomeFungiCanyonIsland, 0, rbr_RealisticBiomeBase, [], 1, 0, 0, ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrs_RealisticBiomeFungiCanyonIsland_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrs_RealisticBiomeFungiCanyonIsland_rReplace(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11,
var_12, var_13, var_14); }],
rt_TerrainSmallSupport, 0, rt_TerrainBase, [], 1, 0, 0, ["$generateNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rt_TerrainSmallSupport_generateNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }],
rbrl_RealisticBiomeMountainChain, 0, rbr_RealisticBiomeBase, [], 1, 0, () => rbrl_RealisticBiomeMountainChain_$callClinit(), ["$rNoise", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7) { return rbrl_RealisticBiomeMountainChain_rNoise(this, var_1, var_2, var_3, var_4, var_5, var_6, var_7); }, "$rReplace", function(var_1, var_2, var_3, var_4, var_5, var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14) { rbrl_RealisticBiomeMountainChain_rReplace(this, var_1, var_2, var_3, var_4, var_5,
var_6, var_7, var_8, var_9, var_10, var_11, var_12, var_13, var_14); }],
nmbm_Material, 0, jl_Object, [], 1, 0, () => nmbm_Material_$callClinit(), 0,
rs_SurfaceVolcanoAsh, 0, rs_SurfaceBase, [], 1, 0, 0, 0,
nmb_BlockFalling, 0, nmb_Block, [], 1, 0, 0, 0,
rc_MigrationConfig, 0, jl_Object, [], 1, 0, () => rc_MigrationConfig_$callClinit(), 0,
ju_AbstractList$1, 0, jl_Object, [ju_Iterator], 0, 0, 0, ["$hasNext", $rt_wrapFunction0(ju_AbstractList$1_hasNext), "$next", $rt_wrapFunction0(ju_AbstractList$1_next)],
ju_Map$Entry, 0, jl_Object, [], 1537, 0, 0, 0,
ju_MapEntry, 0, jl_Object, [ju_Map$Entry, jl_Cloneable], 0, 0, 0, ["$equals", $rt_wrapFunction1(ju_MapEntry_equals), "$getKey", $rt_wrapFunction0(ju_MapEntry_getKey), "$getValue", $rt_wrapFunction0(ju_MapEntry_getValue)],
ju_HashMap$HashEntry, 0, ju_MapEntry, [], 0, 0, 0, 0,
ju_LinkedHashMap$LinkedHashMapEntry, 0, ju_HashMap$HashEntry, [], 16, 0, 0, 0,
otci_RandomUtils, 0, jl_Object, [], 1, 0, 0, 0,
jl_StringIndexOutOfBoundsException, 0, jl_IndexOutOfBoundsException, [], 1, 0, 0, 0,
ru_PoissonPointNoise$Candidate, 0, jl_Object, [], 16, 0, 0, 0,
rw_ChunkGeneratorRealistic$RiverCarver, 0, jl_Object, [], 1536, 0, 0, 0,
rw_ChunkGeneratorRealistic$carveMountainChainRivers$lambda$_21_0, 0, jl_Object, [rw_ChunkGeneratorRealistic$RiverCarver], 1, 0, 0, ["$carve", $rt_wrapFunction3(rw_ChunkGeneratorRealistic$carveMountainChainRivers$lambda$_21_0_carve)],
nmw_ChunkCoordIntPair, 0, jl_Object, [], 1, 0, 0, 0,
rw_ChunkGeneratorRealistic$hasOpenJunctionWater$lambda$_8_0, 0, jl_Object, [rw_ChunkGeneratorRealistic$RiverCarver], 1, 0, 0, ["$carve", $rt_wrapFunction3(rw_ChunkGeneratorRealistic$hasOpenJunctionWater$lambda$_8_0_carve)],
jl_Double, 0, jl_Number, [jl_Comparable], 1, 0, () => jl_Double_$callClinit(), 0,
ru_ContinentLandmarkNoise$Candidate, 0, jl_Object, [], 16, 0, 0, 0,
ru_IslandPointNoise$IslandCandidate, 0, jl_Object, [], 16, 0, 0, 0,
ru_PoissonPointNoise$Cell, 0, jl_Object, [], 16, 0, 0, 0,
jl_Runnable, 0, jl_Object, [], 1537, 0, 0, 0,
jl_Thread, 0, jl_Object, [jl_Runnable], 1, 0, () => jl_Thread_$callClinit(), 0,
jl_Object$Monitor, 0, jl_Object, [], 0, 0, 0, 0,
jl_IllegalMonitorStateException, 0, jl_RuntimeException, [], 1, 0, 0, 0,
otp_PlatformRunnable, 0, jl_Object, [], 1537, 0, 0, 0,
jl_Object$monitorExit$lambda$_8_1, 0, jl_Object, [otp_PlatformRunnable], 1, 0, 0, 0,
jl_Thread$UncaughtExceptionHandler, 0, jl_Object, [], 1537, 0, 0, 0,
jl_DefaultUncaughtExceptionHandler, 0, jl_Object, [jl_Thread$UncaughtExceptionHandler], 1, 0, 0, 0,
oti_AsyncCallback, 0, jl_Object, [], 1537, 0, 0, 0,
otpp_AsyncCallbackWrapper, 0, jl_Object, [oti_AsyncCallback], 0, 0, 0, ["$complete", $rt_wrapFunction1(otpp_AsyncCallbackWrapper_complete), "$error", $rt_wrapFunction1(otpp_AsyncCallbackWrapper_error)],
jl_Object$monitorEnterWait$lambda$_6_0, 0, jl_Object, [otp_PlatformRunnable], 1, 0, 0, 0,
ju_Queue, 0, jl_Object, [ju_Collection], 1537, 0, 0, 0,
ju_Deque, 0, jl_Object, [ju_Queue, ju_SequencedCollection], 1537, 0, 0, 0,
ju_ArrayDeque, 0, ju_AbstractCollection, [ju_Deque, jl_Cloneable, ji_Serializable], 1, 0, 0, 0]);
$rt_metadata([ru_CliffCalculator, 0, jl_Object, [], 1, 0, 0, 0,
ru_SnowheightCalculator, 0, jl_Object, [], 1, 0, 0, 0,
ju_LinkedHashMapKeySet, 0, ju_AbstractSet, [ju_SequencedSet], 0, 0, 0, ["$size", $rt_wrapFunction0(ju_LinkedHashMapKeySet_size), "$iterator", $rt_wrapFunction0(ju_LinkedHashMapKeySet_iterator)],
rm_MapVolcano, 0, jl_Object, [], 1, 0, 0, 0,
jlr_Array, 0, jl_Object, [], 17, 0, 0, 0,
ju_ConcurrentModificationException, 0, jl_RuntimeException, [], 1, 0, 0, 0,
ru_TerrainMath, 0, jl_Object, [], 1, 0, 0, 0,
ju_AbstractMap$SimpleEntry, 0, jl_Object, [ju_Map$Entry, ji_Serializable], 1, 0, 0, ["$getValue", $rt_wrapFunction0(ju_AbstractMap$SimpleEntry_getValue), "$getKey", $rt_wrapFunction0(ju_AbstractMap$SimpleEntry_getKey), "$equals", $rt_wrapFunction1(ju_AbstractMap$SimpleEntry_equals)],
ju_TreeMap$TreeNode, 0, ju_AbstractMap$SimpleEntry, [], 0, 0, 0, 0,
ju_WeakHashMap, 0, ju_AbstractMap, [ju_Map], 1, 0, 0, 0,
jl_NegativeArraySizeException, 0, jl_RuntimeException, [], 1, 0, 0, 0,
jlr_ReferenceQueue, 0, jl_Object, [], 1, 0, 0, 0,
jlr_Reference, 0, jl_Object, [], 1025, 0, 0, 0,
jlr_WeakReference, 0, jlr_Reference, [], 1, 0, 0, 0,
ju_WeakHashMap$Entry, 0, jlr_WeakReference, [ju_Map$Entry], 16, 0, 0, 0,
ju_LinkedHashMapIterator, 0, jl_Object, [], 0, 0, 0, ["$hasNext", $rt_wrapFunction0(ju_LinkedHashMapIterator_hasNext)],
ju_LinkedHashMapIterator$KeyIterator, 0, ju_LinkedHashMapIterator, [ju_Iterator], 0, 0, 0, ["$next", $rt_wrapFunction0(ju_LinkedHashMapIterator$KeyIterator_next)],
aw_CaveMath, 0, jl_Object, [], 1, 0, () => aw_CaveMath_$callClinit(), 0,
otr_EventQueue$Event, 0, jl_Object, [], 1537, 0, 0, 0,
jl_ThreadInterruptHandler, 0, jl_Object, [], 1537, 0, 0, 0,
jlr_ReferenceQueue$RemoveCallback, 0, jl_Object, [otr_EventQueue$Event, otp_PlatformRunnable, oti_AsyncCallback, jl_ThreadInterruptHandler], 0, 0, 0, 0,
ju_AbstractMap$KeySet, 0, ju_AbstractSet, [], 0, 0, 0, ["$iterator", $rt_wrapFunction0(ju_AbstractMap$KeySet_iterator)],
ju_NoSuchElementException, 0, jl_RuntimeException, [], 1, 0, 0, 0,
ju_AbstractMap$KeySet$1, 0, jl_Object, [ju_Iterator], 0, 0, 0, ["$hasNext", $rt_wrapFunction0(ju_AbstractMap$KeySet$1_hasNext), "$next", $rt_wrapFunction0(ju_AbstractMap$KeySet$1_next)],
ju_HashMap$1, 0, ju_AbstractSet, [], 0, 0, 0, ["$iterator", $rt_wrapFunction0(ju_HashMap$1_iterator)],
ju_HashMap$AbstractMapIterator, 0, jl_Object, [], 0, 0, 0, ["$hasNext", $rt_wrapFunction0(ju_HashMap$AbstractMapIterator_hasNext)],
ju_HashMap$KeyIterator, 0, ju_HashMap$AbstractMapIterator, [ju_Iterator], 0, 0, 0, ["$next", $rt_wrapFunction0(ju_HashMap$KeyIterator_next)],
ju_TreeMap$EntrySet, 0, ju_AbstractSet, [ju_SequencedSet], 0, 0, 0, 0,
ju_TreeMap$EntryIterator, 0, jl_Object, [ju_Iterator], 0, 0, 0, 0]);
let $rt_booleanArrayCls = $rt_arraycls($rt_booleancls),
$rt_charArrayCls = $rt_arraycls($rt_charcls),
$rt_byteArrayCls = $rt_arraycls($rt_bytecls),
$rt_shortArrayCls = $rt_arraycls($rt_shortcls),
$rt_intArrayCls = $rt_arraycls($rt_intcls),
$rt_floatArrayCls = $rt_arraycls($rt_floatcls),
$rt_doubleArrayCls = $rt_arraycls($rt_doublecls);
$rt_stringPool(["Can\'t enter monitor from another thread synchronously", "0", "null", "[L", "false", "true", ":", ":1:0:0", "water", "lava", "minecraft:air", "minecraft:snow_layer", "blocks", "[\"", "\",\"", "\"]", "catalog", "structures", "[", "{\"chunks\":[", "-47", "9007199254740993", "-9223372036854775808", "-863592958400900545", "]", ",\"spawn\":[", ",", "{\"seed\":\"", "\",\"x\":", ",\"z\":", ",\"attempts\":", ",\"viable\":", "}", "]}", "2.0.9", "No landmark fixture", "\",\"chunk\":", ",\"ids\":", ",\"surfaces\":",
",\"maskHash\":", ",\"heightBits\":", ",\"landmarks\":", "No river junction fixture", "Invalid biome sample grid", "Hot Plains (Canyon)", "RealisticBiomeOceanSnowShallow", "RealisticBiomeOceanColdShallow", "RealisticBiomeOceanHotShallow", "RealisticBiomeOceanWetShallow", "RealisticBiomeOceanSnowDeep", "RealisticBiomeOceanColdDeep", "RealisticBiomeOceanHotDeep", "RealisticBiomeOceanWetDeep", "BiomesOPlenty", "Thaumcraft", "Tainted Land", "Magical Forest", "RWG Support: failed to add biome", "Hot Plains Canyon Island",
"Ocean", "Plains", "Desert", "Forest", "Taiga", "Swampland", "River", "Ice Plains", "MushroomIsland", "MushroomIslandShore", "Beach", "Deep Ocean", "Sunflower Plains", "Ice Plains Spikes", "Eerie", "Eldritch Lands", ", ", "String is empty", "String contains invalid digits: ", "String contains digits out of radix ", ": ", "The value is too big for long type", "The value is too big for long type: ", "Illegal radix: ", "String is null", "minecraft:bedrock", "minecraft:cobblestone", "minecraft:dirt", "minecraft:flowing_lava",
"minecraft:flowing_water", "minecraft:glowstone", "minecraft:grass", "minecraft:gravel", "minecraft:ice", "minecraft:lava", "minecraft:obsidian", "minecraft:packed_ice", "minecraft:sand", "minecraft:sandstone", "minecraft:snow", "minecraft:stained_hardened_clay", "minecraft:stone", "minecraft:water", "Terrain sample stride must be a divisor of 16", "Ice River", "Cold River", "Temperate River", "Hot River", "Wet River", "River Oasis", "Ice Ocean", "Cold Ocean", "Temperate Ocean", "Hot Ocean", "Wet Ocean", "Ocean Oasis",
"Snow Desert", "Snow Forest", "Cold Plains", "Cold Forest", "Hot Plains", "Hot Forest", "Hot Desert", "Plains (RWG)", "Tropical Island", "Redwood", "Jungle (RWG)", "Oasis", "Temperate Forest", "Jungle Mesa", "High Rainforest", "Jungle Hills", "Jungle Canyon", "Redwood Jungle", "\n", "(this Collection)", "", "minimumDistance and rounds must be positive", "Positive bound required", "NONE", "PUZZLE", "LIT_PORTAL", "UNLIT_PORTAL", "Unknown biome ", "minecraft:netherrack", "minecraft:mycelium", "BiomesOPlenty:hardDirt",
"BiomesOPlenty:cragRock", "BiomesOPlenty:longGrass", "BiomesOPlenty:hardIce", "minecraft:hardened_clay", "BiomesOPlenty:originGrass", "BiomesOPlenty:hardSand", "BiomesOPlenty:mud", "BiomesOPlenty:bopGrass", "BiomesOPlenty:flesh", "BiomesOPlenty:ashStone", "BiomesOPlenty:driedDirt", "minecraft:soul_sand", "BiomesOPlenty:ash", "BiomesOPlenty:overgrownNetherrack", "TwilightForest:tile.TFDeadrock", "ToxicEverglades:blockDarkWorldGround", "GalaxySpace:venusblocks", "GalaxySpace:plutoblocks", "GalaxySpace:ioblocks",
"GalaxySpace:titanblocks", "GalaxySpace:barnardaCgrass", "Missing biome surface ", "minecraft:end_stone", "ToxicEverglades:blockDarkWorldGround2", "GalaxySpace:barnardaCdirt", "SNOW", "COLD", "HOT", "WET", "SMALL", "TEST", "CORE", "BORDER", "COLD_BORDER", "HOT_BORDER", "VERY_COLD_BORDER", "VERY_HOT_BORDER", "LITTORAL", "ISLAND", "SMALL_ISLAND", "LARGE_ISLAND", "RealisticBiomeOceanKelpForest", "RealisticBiomeOceanCoralReef", "Flower Field", "Jungle Mesa Island", "Jade Cliffs", "Bamboo Forest", "Bayou", "Bog",
"Boreal Forest", "Brushland", "Canyon", "Chaparral", "Cherry Blossom Grove", "Coniferous Forest", "Coral Reef", "Dead Forest", "Dead Swamp", "Deciduous Forest", "Eucalyptus Forest", "Fen", "Frost Forest", "Fungi Forest", "Garden", "Grove", "Heathland", "Highland", "Kelp Forest", "Land of Lakes Marsh", "Lavender Fields", "Lush Desert", "Lush Swamp", "Mangrove", "Maple Woods", "Marsh", "Meadow", "Mountain", "Ominous Woods", "Outback", "Phantasmagoric Inferno", "Prairie", "Quagmire", "Rainforest", "Redwood Forest",
"Sacred Springs", "Seasonal Forest", "Shield", "Shrubland", "Sludgepit", "Snowy Coniferous Forest", "Temperate Rainforest", "Tropical Rainforest", "Tropics", "Tundra", "Volcano", "Wetland", "Woodland", "main"]);
jl_String.prototype.toString = function() {
    return $rt_ustr(this);
};
jl_String.prototype.valueOf = jl_String.prototype.toString;
jl_Object.prototype.toString = function() {
    return $rt_ustr(jl_Object_toString(this));
};
jl_Object.prototype.__teavm_class__ = function() {
    return $dbg_class(this);
};
let $rt_export_main = $rt_mainStarter(aw_Rwg2Exports_main);
$rt_export_main.javaException = $rt_javaException;
let $rt_jso_marker = Symbol('jsoClass');
(() => {
    let c;
    c = ru_ContinentalNoise.prototype;
    c.dungeonWarpZ = $rt_callWithReceiver(ru_ContinentalNoise_dungeonWarpZ$exported$1);
    c.dungeonGeometry = $rt_callWithReceiver(ru_ContinentalNoise_dungeonGeometry$exported$0);
    c.dungeonSeeds = $rt_callWithReceiver(ru_ContinentalNoise_dungeonSeeds$exported$2);
    c.dungeonWarpX = $rt_callWithReceiver(ru_ContinentalNoise_dungeonWarpX$exported$3);
    c = aw_Rwg2Exports$DungeonPoint.prototype;
    c.complete = $rt_callWithReceiver(aw_Rwg2Exports$DungeonPoint_complete$exported$1);
    c.sample = $rt_callWithReceiver(aw_Rwg2Exports$DungeonPoint_sample$exported$0);
})();
function $rt_export_class_ContinentalNoise_45()  {
    throw new Error("Can't instantiate this class directly");
};
$rt_export_class_ContinentalNoise_45.prototype = ru_ContinentalNoise.prototype;
function $rt_export_class_DungeonPoint_110()  {
    throw new Error("Can't instantiate this class directly");
};
$rt_export_class_DungeonPoint_110.prototype = aw_Rwg2Exports$DungeonPoint.prototype;
export { $rt_export_main as main, $rt_export_class_ContinentalNoise_45 as ContinentalNoise, $rt_export_class_DungeonPoint_110 as DungeonPoint, aw_Rwg2Exports_configure$exported$0 as configure, aw_Rwg2Exports_finalChunk$exported$1 as finalChunk, aw_Rwg2Exports_finalSamples$exported$2 as finalSamples, aw_Rwg2Exports_prepareGpuBlend$exported$3 as prepareGpuBlend, aw_Rwg2Exports_acceptGpuBlend$exported$4 as acceptGpuBlend, aw_Rwg2Exports_referenceGpuBlend$exported$5 as referenceGpuBlend, aw_Rwg2Exports_cancelGpuBlend$exported$6 as cancelGpuBlend,
aw_Rwg2Exports_structureBlocks$exported$7 as structureBlocks, aw_Rwg2Exports_altarSurface$exported$8 as altarSurface, aw_Rwg2Exports_mask$exported$9 as mask, aw_Rwg2Exports_dungeonPointChunk$exported$10 as dungeonPointChunk, aw_Rwg2Exports_dungeonRawOcean$exported$11 as dungeonRawOcean, aw_Rwg2Exports_dungeonContinent$exported$12 as dungeonContinent, aw_Rwg2Exports_dungeonLakeIsLava$exported$13 as dungeonLakeIsLava, aw_Rwg2Exports_rawHeight$exported$14 as rawHeight, aw_Rwg2Exports_oreTerrainHeight$exported$15 as oreTerrainHeight,
aw_Rwg2Exports_surfaces$exported$16 as surfaces, aw_Rwg2Exports_landmarkChunk$exported$17 as landmarkChunk, aw_Rwg2Exports_landmarkChunkParts$exported$18 as landmarkChunkParts, aw_Rwg2Exports_riverCandidateMask$exported$19 as riverCandidateMask, aw_Rwg2Exports_riverJunctionMaximum$exported$20 as riverJunctionMaximum, aw_Rwg2Exports_villageViable$exported$21 as villageViable, aw_Rwg2Exports_previewSamples$exported$22 as previewSamples };
