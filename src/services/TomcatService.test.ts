import { TomcatService } from './TomcatService';
import * as vscode from 'vscode';
import { Settings, TomcatState } from '../types';

// Mock dependencies
jest.mock('vscode', () => ({
    OutputChannel: jest.fn(),
    Uri: {
        file: jest.fn((path) => ({ fsPath: path })),
    },
    window: {
        showErrorMessage: jest.fn(),
        showInformationMessage: jest.fn(),
    },
}), { virtual: true });

jest.mock('fs-extra', () => ({
    existsSync: jest.fn(),
    emptyDirSync: jest.fn(),
    promises: {},
}));

describe('TomcatService 기동 완료 로그 감지', () => {
    let service: TomcatService;
    let mockLog: vscode.OutputChannel;

    beforeEach(() => {
        jest.clearAllMocks();
        mockLog = { appendLine: jest.fn(), show: jest.fn(), clear: jest.fn() } as unknown as vscode.OutputChannel;
        const settings = { projectRoot: '/proj', tomcatPath: '/tomcat', jdkPath: '/jdk' } as unknown as Settings;
        const state = { contextRoot: 'app', port: 8080 } as unknown as TomcatState;
        const uri = { fsPath: '/ext' } as unknown as vscode.Uri;
        service = new TomcatService(mockLog, settings, state, uri);
    });

    // private 메서드를 동작 검증 목적으로 접근
    const isComplete = (line: string): boolean =>
        (service as unknown as { _isStartupCompleteLine(l: string): boolean })._isStartupCompleteLine(line);

    it('영어 로케일 완료 로그를 감지한다', () => {
        expect(isComplete('org.apache.catalina.startup.Catalina.start Server startup in [1234] milliseconds')).toBe(true);
        expect(isComplete('Server startup in 980 ms')).toBe(true);
    });

    it('한글 로케일 완료 로그를 어순과 무관하게 감지한다', () => {
        expect(isComplete('서버가 [1234] 밀리초 내에 시작되었습니다')).toBe(true);
        // 버전별 어순/문구 차이도 흡수
        expect(isComplete('[1234] 밀리초 내에 서버가 시작되었습니다')).toBe(true);
        expect(isComplete('서버 시작 [1234] 밀리초')).toBe(true);
    });

    it('완료와 무관한 일반 로그는 감지하지 않는다', () => {
        expect(isComplete('정보: Initializing ProtocolHandler')).toBe(false);
        expect(isComplete('밀리초 단위 응답 시간 측정')).toBe(false); // '밀리초'만 있고 '시작/기동' 없음
        expect(isComplete('Deploying web application directory')).toBe(false);
        expect(isComplete('')).toBe(false);
    });
});
