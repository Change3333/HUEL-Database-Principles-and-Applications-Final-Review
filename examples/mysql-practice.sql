-- 河南财经政法大学《数据库原理与应用》期末复习资料（同学自编）
-- 选课与借阅情境均为虚构数据，仅在自己的 MySQL 8.0.16+ 练习环境中使用。
-- 本文件不删除已有数据库或表，不创建用户，不改变权限。
-- 建议先确认没有同名数据库。若有重名，请先替换下方库名，遇错请停止。
SET NAMES utf8mb4;
CREATE DATABASE huel_review_lab CHARACTER SET utf8mb4;
USE huel_review_lab;

-- 选课库
CREATE TABLE Student (
  Sno CHAR(9) NOT NULL PRIMARY KEY,
  Sname VARCHAR(20) NOT NULL UNIQUE,
  Ssex CHAR(2),
  Sage SMALLINT,
  Sdept VARCHAR(20) DEFAULT '未分配',
  CHECK (Ssex IN ('男','女')),
  CHECK (Sage BETWEEN 15 AND 45)
);
CREATE TABLE Course (
  Cno CHAR(4) NOT NULL PRIMARY KEY,
  Cname VARCHAR(40) NOT NULL,
  Cpno CHAR(4),
  Ccredit SMALLINT,
  FOREIGN KEY (Cpno) REFERENCES Course(Cno),
  CHECK (Ccredit > 0)
);
CREATE TABLE SC (
  Sno CHAR(9) NOT NULL,
  Cno CHAR(4) NOT NULL,
  Grade SMALLINT,
  PRIMARY KEY (Sno,Cno),
  FOREIGN KEY (Sno) REFERENCES Student(Sno),
  FOREIGN KEY (Cno) REFERENCES Course(Cno),
  CHECK (Grade IS NULL OR Grade BETWEEN 0 AND 100)
);

INSERT INTO Student VALUES
  ('S001', '安澜', '女', 19, 'CS'),
  ('S002', '方晨', '男', 21, 'CS'),
  ('S003', '林乔', '女', 20, 'MA'),
  ('S004', '叶凡', '男', 19, 'IS'),
  ('S005', '沈夏', '女', 22, 'IS'),
  ('S006', '宋芷', '女', 18, 'MA'),
  ('S007', '陆川', '男', 21, 'CS'),
  ('S008', '何月', '女', 20, 'MA');
INSERT INTO Course VALUES
  ('C1', '数据库系统', NULL, 4),
  ('C2', '数学', NULL, 3),
  ('C6', '信息基础', NULL, 2),
  ('C3', '数据建模', 'C1', 3),
  ('C4', '网络概论', 'C6', 2),
  ('C7', '程序设计', 'C6', 3),
  ('C5', '算法基础', 'C7', 3);
INSERT INTO SC VALUES
  ('S001', 'C1', 94),
  ('S001', 'C2', 82),
  ('S001', 'C3', 88),
  ('S002', 'C1', 79),
  ('S002', 'C2', 89),
  ('S002', 'C3', NULL),
  ('S003', 'C1', 51),
  ('S003', 'C5', 71),
  ('S004', 'C1', 63),
  ('S004', 'C2', 59),
  ('S005', 'C1', 86),
  ('S005', 'C4', NULL),
  ('S006', 'C2', 76),
  ('S006', 'C7', 83),
  ('S007', 'C1', 98),
  ('S007', 'C5', 76),
  ('S007', 'C6', 69);

-- 借阅库
CREATE TABLE Reader (
  Rid CHAR(3) NOT NULL PRIMARY KEY, Rname VARCHAR(20) NOT NULL, Dept VARCHAR(20)
);
CREATE TABLE Book (
  Bid CHAR(3) NOT NULL PRIMARY KEY, Title VARCHAR(30), Category VARCHAR(16), Price DECIMAL(7,2)
);
CREATE TABLE Loan (
  Rid CHAR(3) NOT NULL, Bid CHAR(3) NOT NULL, DaysOut INT,
  PRIMARY KEY (Rid,Bid),
  FOREIGN KEY (Rid) REFERENCES Reader(Rid),
  FOREIGN KEY (Bid) REFERENCES Book(Bid)
);

INSERT INTO Reader VALUES
  ('R01', '林青', 'CS'),
  ('R02', '陈安', 'IS'),
  ('R03', '赵星', 'CS'),
  ('R04', '钱月', 'MA'),
  ('R05', '顾远', 'MA'),
  ('R06', '安言', 'IS');
INSERT INTO Book VALUES
  ('B01', '数据库基础', '技术', 50),
  ('B02', '逻辑入门', '数学', 36),
  ('B03', '数据库实践', '技术', 65),
  ('B04', '短篇小说', '文学', 28),
  ('B05', '算法笔记', '技术', 82),
  ('B06', '微积分', '数学', 40);
INSERT INTO Loan VALUES
  ('R01', 'B01', 12),
  ('R01', 'B02', 4),
  ('R02', 'B03', 18),
  ('R03', 'B01', NULL),
  ('R03', 'B02', 6),
  ('R03', 'B05', 20),
  ('R04', 'B02', 11),
  ('R04', 'B04', 9),
  ('R05', 'B04', NULL);

-- 首次运行应为 17 条选课记录、15 个非空分数、7 名选课学生。
SELECT COUNT(*) AS enrollments, COUNT(Grade) AS scores, COUNT(DISTINCT Sno) AS students FROM SC;
