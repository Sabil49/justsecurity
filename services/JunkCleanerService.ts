// services/JunkCleanerService.ts - PRODUCTION READY VERSION (FIXED)
import * as Application from 'expo-application';
import { cacheDirectory, deleteAsync, documentDirectory, getInfoAsync, readDirectoryAsync } from 'expo-file-system/legacy';

export interface JunkCategory {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  icon: string;
  size: number;
  fileCount: number;
  files: JunkFile[];
  checked: boolean;
  canClean: boolean;
}

export interface JunkFile {
  path: string;
  name: string;
  size: number;
  modifiedTime?: number;
  extension?: string;
}

export interface ScanProgress {
  currentCategory: string;
  filesScanned: number;
  totalFiles: number;
  percentage: number;
  categoryName?: string;
}

export interface CleanProgress {
  filesDeleted: number;
  totalFiles: number;
  bytesFreed: number;
  percentage: number;
  currentFile?: string;
}

export interface CleanResult {
  bytesFreed: number;
  filesDeleted: number;
  errors: CleanError[];
  categoriesCleaned: string[];
}

export interface CleanError {
  file: string;
  error: string;
  category: string;
}

class JunkCleanerService {
  
  // Junk file patterns
  private readonly JUNK_PATTERNS = {
    cache: ['.cache', 'cache', 'Cache'],
    temp: ['tmp', 'temp', '.tmp', '.temp'],
    thumbnail: ['thumbnail', 'thumbnails', '.thumbnails', 'DCIM/.thumbnails'],
    logs: ['.log'],
    backup: ['.bak', '.backup', '.old'],    apk: ['.apk'],
    residual: ['uninstalled', 'removed', 'deleted'],
  };

  // File extensions to ignore (system/important files)
  private readonly PROTECTED_EXTENSIONS = [
    '.db', '.db-shm', '.db-wal', // Databases
    '.realm', // Realm databases
    '.sqlite', '.sqlite3', // SQLite
    '.json', '.xml', // Config files
    '.plist', // iOS config
  ];

  // Protected directories (never clean)
  private readonly PROTECTED_DIRS = [
    'RCTAsyncLocalStorage',
    'RNAsyncStorage',
    'SQLite',
    'databases',
    'shared_prefs',
    'files/DCIM', // User photos
    'files/Pictures', // User pictures
    'files/Documents', // User documents
    'files/Movies', // User videos
    'files/Music', // User music
  ];

  /**
   * ✅ MAIN SCAN METHOD - Comprehensive junk detection
   */
  async scanForJunk(
    onProgress: (progress: ScanProgress) => void
  ): Promise<JunkCategory[]> {
    console.log('🔍 Starting comprehensive junk scan...');
    
    const categories: JunkCategory[] = [
      {
        id: 'cache',
        title: 'App Cache',
        subtitle: 'Scanning...',
        description: 'Temporary cached data from apps',
        icon: '📦',
        size: 0,
        fileCount: 0,
        files: [],
        checked: true,
        canClean: true,
      },
      {
        id: 'temp',
        title: 'Temporary Files',
        subtitle: 'Scanning...',
        description: 'Temporary files no longer needed',
        icon: '🗂️',
        size: 0,
        fileCount: 0,
        files: [],
        checked: true,
        canClean: true,
      },
      {
        id: 'thumbnails',
        title: 'Image Thumbnails',
        subtitle: 'Scanning...',
        description: 'Cached image previews',
        icon: '🖼️',
        size: 0,
        fileCount: 0,
        files: [],
        checked: true,
        canClean: true,
      },
      {
        id: 'logs',
        title: 'Log Files',
        subtitle: 'Scanning...',
        description: 'Old application logs',
        icon: '📝',
        size: 0,
        fileCount: 0,
        files: [],
        checked: true,
        canClean: true,
      },
      {
        id: 'apk',
        title: 'Installation Files',
        subtitle: 'Scanning...',
        description: 'APK files and installers',
        icon: '📱',
        size: 0,
        fileCount: 0,
        files: [],
        checked: false, // Don't auto-select APKs
        canClean: true,
      },
      {
        id: 'backup',
        title: 'Old Backups',
        subtitle: 'Scanning...',
        description: 'Backup and old files',
        icon: '💾',
        size: 0,
        fileCount: 0,
        files: [],
        checked: false, // Don't auto-select backups
        canClean: true,
      },
    ];

    try {
      const totalSteps = categories.length;
      let currentStep = 0;

      // 1. SCAN APP CACHE
      onProgress({
        currentCategory: 'Scanning app cache...',
        filesScanned: currentStep,
        totalFiles: totalSteps,
        percentage: (currentStep / totalSteps) * 100,
        categoryName: 'App Cache',
      });

      const cacheResult = await this.scanCache();
      categories[0].size = cacheResult.totalSize;
      categories[0].fileCount = cacheResult.files.length;
      categories[0].files = cacheResult.files;
      categories[0].subtitle = this.formatSize(cacheResult.totalSize);
      currentStep++;

      // 2. SCAN TEMPORARY FILES
      onProgress({
        currentCategory: 'Scanning temporary files...',
        filesScanned: currentStep,
        totalFiles: totalSteps,
        percentage: (currentStep / totalSteps) * 100,
        categoryName: 'Temporary Files',
      });

      const tempResult = await this.scanTempFiles();
      categories[1].size = tempResult.totalSize;
      categories[1].fileCount = tempResult.files.length;
      categories[1].files = tempResult.files;
      categories[1].subtitle = this.formatSize(tempResult.totalSize);
      currentStep++;

      // 3. SCAN THUMBNAILS
      onProgress({
        currentCategory: 'Scanning thumbnails...',
        filesScanned: currentStep,
        totalFiles: totalSteps,
        percentage: (currentStep / totalSteps) * 100,
        categoryName: 'Image Thumbnails',
      });

      const thumbnailResult = await this.scanThumbnails();
      categories[2].size = thumbnailResult.totalSize;
      categories[2].fileCount = thumbnailResult.files.length;
      categories[2].files = thumbnailResult.files;
      categories[2].subtitle = this.formatSize(thumbnailResult.totalSize);
      currentStep++;

      // 4. SCAN LOG FILES
      onProgress({
        currentCategory: 'Scanning log files...',
        filesScanned: currentStep,
        totalFiles: totalSteps,
        percentage: (currentStep / totalSteps) * 100,
        categoryName: 'Log Files',
      });

      const logResult = await this.scanLogs();
      categories[3].size = logResult.totalSize;
      categories[3].fileCount = logResult.files.length;
      categories[3].files = logResult.files;
      categories[3].subtitle = this.formatSize(logResult.totalSize);
      currentStep++;

      // 5. SCAN APK FILES
      onProgress({
        currentCategory: 'Scanning installation files...',
        filesScanned: currentStep,
        totalFiles: totalSteps,
        percentage: (currentStep / totalSteps) * 100,
        categoryName: 'Installation Files',
      });

      const apkResult = await this.scanAPKFiles();
      categories[4].size = apkResult.totalSize;
      categories[4].fileCount = apkResult.files.length;
      categories[4].files = apkResult.files;
      categories[4].subtitle = this.formatSize(apkResult.totalSize);
      currentStep++;

      // 6. SCAN BACKUP FILES
      onProgress({
        currentCategory: 'Scanning old backups...',
        filesScanned: currentStep,
        totalFiles: totalSteps,
        percentage: (currentStep / totalSteps) * 100,
        categoryName: 'Old Backups',
      });

      const backupResult = await this.scanBackupFiles();
      categories[5].size = backupResult.totalSize;
      categories[5].fileCount = backupResult.files.length;
      categories[5].files = backupResult.files;
      categories[5].subtitle = this.formatSize(backupResult.totalSize);
      currentStep++;

      // Final progress
      onProgress({
        currentCategory: 'Scan complete',
        filesScanned: totalSteps,
        totalFiles: totalSteps,
        percentage: 100,
      });

      const totalJunk = categories.reduce((sum, cat) => sum + cat.size, 0);
      const totalFiles = categories.reduce((sum, cat) => sum + cat.fileCount, 0);
      
      console.log(`✅ Scan complete: ${this.formatSize(totalJunk)} junk found in ${totalFiles} files`);

      return categories;
    } catch (error) {
      console.error('❌ Junk scan error:', error);
      throw error;
    }
  }

  /**
   * ✅ SCAN APP CACHE
   */
  private async scanCache(): Promise<{ totalSize: number; files: JunkFile[] }> {
    const files: JunkFile[] = [];
    let totalSize = 0;

    try {
      // Access the constant directly from the module
      const cacheDir = cacheDirectory;
      if (!cacheDir) {
        console.warn('Cache directory not available');
        return { totalSize, files };
      }

      const result = await this.scanDirectoryRecursive(
        cacheDir,
        (path) => {
          // Scan all cache files except protected ones and temp files
          return !this.isProtectedFile(path) && !this.isTempFile(path);
        }
      );

      return result;
    } catch (error) {
      console.error('Cache scan error:', error);
      return { totalSize, files };
    }
  }

  /**
   * ✅ SCAN TEMPORARY FILES
   */
  private async scanTempFiles(): Promise<{ totalSize: number; files: JunkFile[] }> {
    const files: JunkFile[] = [];
    let totalSize = 0;

    try {
      // Access the constant directly from the module
      const docDir = documentDirectory;
      if (!docDir) return { totalSize, files };

      // Scan for temp patterns
      const result = await this.scanDirectoryRecursive(
        docDir,
        (path) => {
          const lower = path.toLowerCase();
          return (
            this.JUNK_PATTERNS.temp.some(pattern => lower.includes(pattern)) &&
            !this.isProtectedFile(path)
          );
        }
      );

      // Also scan cache directory for temp files
      const cacheDir = cacheDirectory;
      if (cacheDir) {
        const cacheTemp = await this.scanDirectoryRecursive(
          cacheDir,
          (path) => {
            const lower = path.toLowerCase();
            return this.JUNK_PATTERNS.temp.some(pattern => lower.includes(pattern));
          }
        );
        result.files.push(...cacheTemp.files);
        result.totalSize += cacheTemp.totalSize;
      }

      return result;
    } catch (error) {
      console.error('Temp files scan error:', error);
      return { totalSize, files };
    }
  }

  /**
   * ✅ SCAN THUMBNAILS
   */
  private async scanThumbnails(): Promise<{ totalSize: number; files: JunkFile[] }> {
    const files: JunkFile[] = [];
    let totalSize = 0;

    try {
      const docDir = documentDirectory;
      if (!docDir) return { totalSize, files };

      const result = await this.scanDirectoryRecursive(
        docDir,
        (path) => {
          const lower = path.toLowerCase();
          return this.JUNK_PATTERNS.thumbnail.some(pattern => lower.includes(pattern));
        }
      );

      return result;
    } catch (error) {
      console.error('Thumbnail scan error:', error);
      return { totalSize, files };
    }
  }

  /**
   * ✅ SCAN LOG FILES
   */
  private async scanLogs(): Promise<{ totalSize: number; files: JunkFile[] }> {
    const files: JunkFile[] = [];
    let totalSize = 0;

    try {
      const docDir = documentDirectory;
      if (!docDir) return { totalSize, files };

      const result = await this.scanDirectoryRecursive(
        docDir,
        (path) => {
          const lower = path.toLowerCase();
          return (
            this.JUNK_PATTERNS.logs.some(pattern => lower.endsWith(pattern)) &&
            !this.isProtectedFile(path)
          );
        }
      );

      return result;
    } catch (error) {
      console.error('Log files scan error:', error);
      return { totalSize, files };
    }
  }

  /**
   * ✅ SCAN APK FILES
   */
  private async scanAPKFiles(): Promise<{ totalSize: number; files: JunkFile[] }> {
    const files: JunkFile[] = [];
    let totalSize = 0;

    try {
      const docDir = documentDirectory;
      if (!docDir) return { totalSize, files };

      const result = await this.scanDirectoryRecursive(
        docDir,
        (path) => path.toLowerCase().endsWith('.apk')
      );

      return result;
    } catch (error) {
      console.error('APK scan error:', error);
      return { totalSize, files };
    }
  }

  /**
   * ✅ SCAN BACKUP FILES
   */
  private async scanBackupFiles(): Promise<{ totalSize: number; files: JunkFile[] }> {
    const files: JunkFile[] = [];
    let totalSize = 0;

    try {
      const docDir = documentDirectory;
      if (!docDir) return { totalSize, files };

      const result = await this.scanDirectoryRecursive(
        docDir,
        (path) => {
          const lower = path.toLowerCase();
          return (
            this.JUNK_PATTERNS.backup.some(pattern => lower.endsWith(pattern)) &&
            !this.isProtectedFile(path)
          );
        }
      );

      return result;
    } catch (error) {
      console.error('Backup scan error:', error);
      return { totalSize, files };
    }
  }

  /**
   * ✅ RECURSIVE DIRECTORY SCANNER with filter
   */
  private async scanDirectoryRecursive(
    dir: string,
    filter: (path: string) => boolean,
   depth: number = 0,
   maxDepth: number = 20
  ): Promise<{ totalSize: number; files: JunkFile[] }> {
    let totalSize = 0;
    const files: JunkFile[] = [];

    try {
     // Prevent excessive recursion
     if (depth > maxDepth) {
       console.warn(`Max depth ${maxDepth} reached for ${dir}`);
       return { totalSize, files };
     }

      const info = await getInfoAsync(dir);
      if (!info.exists) return { totalSize, files };

      // Check if this directory is protected
      if (this.isProtectedDirectory(dir)) {
        return { totalSize, files };
      }

      // If it's a file, check filter
      if (!info.isDirectory) {
        if (filter(dir)) {
          const fileInfo: JunkFile = {
            path: dir,
            name: this.getFileName(dir),
            size: info.size || 0,
            modifiedTime: info.modificationTime,
            extension: this.getFileExtension(dir),
          };
          files.push(fileInfo);
          totalSize += info.size || 0;
        }
        return { totalSize, files };
      }

      // It's a directory - scan children
      const children = await readDirectoryAsync(dir);

      for (const child of children) {
        const childPath = `${dir}${dir.endsWith('/') ? '' : '/'}${child}`;
        
        try {
          const result = await this.scanDirectoryRecursive(childPath, filter, depth + 1, maxDepth);
          files.push(...result.files);
          totalSize += result.totalSize;
        } catch {
          // Skip files we can't access
          continue;
        }
      }
    } catch {
      // Directory doesn't exist or not accessible
      return { totalSize, files };
    }

    return { totalSize, files };
  }

  /**
   * ✅ CHECK IF FILE IS PROTECTED
   */
  private isProtectedFile(path: string): boolean {
    const lower = path.toLowerCase();
    
    // Check protected extensions
    if (this.PROTECTED_EXTENSIONS.some(ext => lower.endsWith(ext))) {
      return true;
    }

    // Check if it's in a protected directory
    if (this.isProtectedDirectory(path)) {
      return true;
    }

    return false;
  }

  /**
   * ✅ CHECK IF FILE IS TEMP
   */
  private isTempFile(path: string): boolean {
    const lower = path.toLowerCase();
    return this.JUNK_PATTERNS.temp.some(pattern => lower.includes(pattern));
  }

  /**
   * ✅ CHECK IF DIRECTORY IS PROTECTED
   */
  private isProtectedDirectory(path: string): boolean {
    const lower = path.toLowerCase();
    return this.PROTECTED_DIRS.some(dir => lower.includes(dir.toLowerCase()));
  }

  /**
   * ✅ CLEAN JUNK FILES
   */
  async cleanJunk(
    categories: JunkCategory[],
    onProgress: (progress: CleanProgress) => void
  ): Promise<CleanResult> {
    console.log('🧹 Starting junk cleanup...');

    const result: CleanResult = {
      bytesFreed: 0,
      filesDeleted: 0,
      errors: [],
      categoriesCleaned: [],
    };

    try {
      // Get all files to delete from checked categories
      const categoriesToClean = categories.filter(c => c.checked && c.canClean);
      const allFiles = categoriesToClean.flatMap(c => 
        c.files.map(f => ({ file: f, category: c.id }))
      );

      const totalFiles = allFiles.length;
      
      if (totalFiles === 0) {
        console.log('No files to clean');
        return result;
      }

      console.log(`🗑️ Deleting ${totalFiles} files...`);

      for (let i = 0; i < allFiles.length; i++) {
        const { file, category } = allFiles[i];
        
        try {
          const info = await getInfoAsync(file.path);
          
          if (info.exists) {
            await deleteAsync(file.path, { idempotent: true });
            result.bytesFreed += file.size;
            result.filesDeleted++;
            
            if (!result.categoriesCleaned.includes(category)) {
              result.categoriesCleaned.push(category);
            }
          }
        } catch (error) {
          const errorMsg = error instanceof Error ? error.message : 'Unknown error';
          result.errors.push({
            file: file.path,
            error: errorMsg,
            category,
          });
          console.error(`Failed to delete ${file.name}:`, errorMsg);
        }

        // Update progress
        onProgress({
          filesDeleted: result.filesDeleted,
          totalFiles,
          bytesFreed: result.bytesFreed,
          percentage: ((i + 1) / totalFiles) * 100,
          currentFile: file.name,
        });
      }

      console.log(`✅ Cleanup complete: ${this.formatSize(result.bytesFreed)} freed, ${result.filesDeleted}/${totalFiles} files deleted`);
      
      if (result.errors.length > 0) {
        console.warn(`⚠️ ${result.errors.length} errors occurred during cleanup`);
      }

      return result;
    } catch (error) {
      console.error('❌ Cleanup error:', error);
      throw error;
    }
  }

  /**
   * ✅ GET TOTAL SIZE
   */
  getTotalSize(categories: JunkCategory[]): number {
    return categories
      .filter(c => c.checked && c.canClean)
      .reduce((sum, c) => sum + c.size, 0);
  }

  /**
   * ✅ GET TOTAL FILE COUNT
   */
  getTotalFileCount(categories: JunkCategory[]): number {
    return categories
      .filter(c => c.checked && c.canClean)
      .reduce((sum, c) => sum + c.fileCount, 0);
  }

  /**
   * ✅ FORMAT TOTAL SIZE
   */
  formatTotalSize(categories: JunkCategory[]): string {
    const total = this.getTotalSize(categories);
    return this.formatSize(total);
  }

  /**
   * ✅ FORMAT SIZE (bytes to human readable)
   */
  private formatSize(bytes: number): string {
    if (!bytes || bytes === 0) return '0 B';

    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    const index = Math.min(
      units.length - 1,
      Math.floor(Math.log(bytes) / Math.log(1024))
    );
    const value = bytes / Math.pow(1024, index);

    return `${value.toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
  }

  /**
   * ✅ GET FILE NAME from path
   */
  private getFileName(path: string): string {
    return path.split('/').pop() || path;
  }

  /**
   * ✅ GET FILE EXTENSION
   */
  private getFileExtension(path: string): string {
    const match = path.match(/\.([^.]+)$/);
    return match ? match[1].toLowerCase() : '';
  }

  /**
   * ✅ GET APP INFO (for debug/stats)
   */
  async getAppInfo(): Promise<{
    name: string;
    version: string;
    buildNumber: string;
  }> {
    try {
      const name = Application.applicationName;
      const version = Application.nativeApplicationVersion;
      const buildNumber = Application.nativeBuildVersion;

      return {
        name: name || 'Unknown',
        version: version || '1.0.0',
        buildNumber: buildNumber || '1',
      };
    } catch (error) {
      console.error('Failed to get app info:', error);
      return {
        name: 'Unknown',
        version: '1.0.0',
        buildNumber: '1',
      };
    }
  }
}

export const junkCleanerService = new JunkCleanerService();