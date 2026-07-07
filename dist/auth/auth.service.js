"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
let AuthService = class AuthService {
    configService;
    supabaseUrl;
    issuer;
    audience;
    joseModulePromise;
    jwks;
    constructor(configService) {
        this.configService = configService;
        this.supabaseUrl = this.configService.getOrThrow('SUPABASE_URL');
        this.issuer = `${this.supabaseUrl}/auth/v1`;
        this.audience = this.configService.get('SUPABASE_JWT_AUDIENCE');
    }
    async verifyAccessToken(token) {
        try {
            const jose = await this.getJoseModule();
            const jwks = await this.getJwks();
            const options = this.audience
                ? { issuer: this.issuer, audience: this.audience }
                : { issuer: this.issuer };
            const { payload } = await jose.jwtVerify(token, jwks, options);
            return this.mapPayloadToUser(payload);
        }
        catch {
            throw new common_1.UnauthorizedException('Invalid or expired Supabase access token');
        }
    }
    async getJoseModule() {
        this.joseModulePromise ??= import('jose');
        return this.joseModulePromise;
    }
    async getJwks() {
        if (this.jwks) {
            return this.jwks;
        }
        const jose = await this.getJoseModule();
        this.jwks = jose.createRemoteJWKSet(new URL(`${this.issuer}/.well-known/jwks.json`));
        return this.jwks;
    }
    mapPayloadToUser(payload) {
        const sub = payload.sub;
        if (typeof sub !== 'string' || sub.length === 0) {
            throw new common_1.UnauthorizedException('Token is missing subject claim');
        }
        return {
            id: sub,
            email: this.asOptionalString(payload.email),
            role: this.asOptionalString(payload.role),
            aud: Array.isArray(payload.aud)
                ? payload.aud.filter((value) => typeof value === 'string')
                : this.asOptionalString(payload.aud),
            appMetadata: this.asRecord(payload.app_metadata),
            userMetadata: this.asRecord(payload.user_metadata),
            claims: payload,
        };
    }
    asOptionalString(value) {
        return typeof value === 'string' ? value : undefined;
    }
    asRecord(value) {
        return value && typeof value === 'object' && !Array.isArray(value)
            ? value
            : undefined;
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], AuthService);
//# sourceMappingURL=auth.service.js.map